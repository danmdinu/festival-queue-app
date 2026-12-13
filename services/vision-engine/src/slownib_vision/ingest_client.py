"""POST snapshot metrics to the SlowNib API.

Endpoint: `POST {API_INGEST_URL}` — by default
`/api/v1/snapshots/ingest` on localhost. The body is the JSON form of
`SnapshotMetricPayload` and nothing else.

Retries cover transport failures and 408 / 409 / 425 / 429 / 5xx, with
exponential backoff capped by `ingest_backoff_cap_sec`. A `Retry-After`
value in seconds wins, still capped. Other 4xx responses are a contract
problem: one attempt, then the dead letter.

The dead letter is one JSON object per line (the metric plus the reason).
It is the same numeric telemetry. The path is refused when its suffix is
an image or video type.
"""

from __future__ import annotations

import json
import logging
import os
import threading
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Awaitable, Callable

import httpx

from slownib_vision import USER_AGENT
from slownib_vision.privacy import PrivacyViolation, assert_not_media_path, assert_telemetry_only
from slownib_vision.schemas import SnapshotMetricPayload, telemetry_dict

logger = logging.getLogger(__name__)

RETRY_STATUS = frozenset({408, 409, 425, 429, 500, 502, 503, 504})
Sleep = Callable[[float], Awaitable[None]]


@dataclass(frozen=True, slots=True)
class IngestResult:
    ok: bool
    attempts: int
    status_code: int | None


class IngestClient:
    def __init__(
        self,
        url: str,
        *,
        client: httpx.AsyncClient | None = None,
        max_retries: int = 5,
        backoff_base_sec: float = 0.5,
        backoff_cap_sec: float = 8.0,
        dead_letter_path: Path | None = None,
        sleep: Sleep | None = None,
        timeout_sec: float = 10.0,
    ) -> None:
        if not url.startswith(("http://", "https://")):
            raise ValueError("ingest URL must be http(s)")
        if max_retries < 1:
            raise ValueError("max_retries must be >= 1")
        if backoff_base_sec <= 0 or backoff_cap_sec <= 0:
            raise ValueError("backoff must be positive")
        if dead_letter_path is not None:
            assert_not_media_path(dead_letter_path)
        self.url = url
        self.max_retries = max_retries
        self.backoff_base_sec = backoff_base_sec
        self.backoff_cap_sec = backoff_cap_sec
        self.dead_letter_path = dead_letter_path
        self._client = client
        self._owns_client = client is None
        self._sleep = sleep
        self._timeout = httpx.Timeout(timeout_sec, connect=min(5.0, timeout_sec))
        self._file_lock = threading.Lock()

    async def __aenter__(self) -> IngestClient:
        if self._client is None:
            self._client = httpx.AsyncClient(timeout=self._timeout, follow_redirects=False)
        return self

    async def __aexit__(self, *_exc: object) -> None:
        if self._owns_client and self._client is not None:
            await self._client.aclose()
            self._client = None

    async def post_metric(self, payload: SnapshotMetricPayload) -> IngestResult:
        assert_telemetry_only(payload)
        body = telemetry_dict(payload)
        client = self._client
        if client is None:
            async with httpx.AsyncClient(timeout=self._timeout, follow_redirects=False) as owned:
                return await self._post(owned, payload, body)
        return await self._post(client, payload, body)

    async def _post(
        self,
        client: httpx.AsyncClient,
        payload: SnapshotMetricPayload,
        body: dict[str, object],
    ) -> IngestResult:
        headers = {
            "user-agent": USER_AGENT,
            "idempotency-key": f"{body['camera_id']}:{body['timestamp']}",
        }
        last_reason = "not attempted"
        last_status: int | None = None
        for attempt in range(1, self.max_retries + 1):
            try:
                response = await client.post(self.url, json=body, headers=headers)
            except httpx.TransportError as exc:
                last_reason = exc.__class__.__name__
                last_status = None
                if attempt < self.max_retries:
                    await self._pause(self._delay(attempt, None))
                    continue
                break

            last_status = response.status_code
            if 200 <= response.status_code < 300:
                return IngestResult(ok=True, attempts=attempt, status_code=response.status_code)
            last_reason = f"HTTP {response.status_code}"
            if response.status_code not in RETRY_STATUS or attempt >= self.max_retries:
                break
            await self._pause(self._delay(attempt, response))

        self._dead_letter(payload, body, last_reason, attempt)
        return IngestResult(ok=False, attempts=attempt, status_code=last_status)

    def _delay(self, attempt: int, response: httpx.Response | None) -> float:
        if response is not None:
            header = response.headers.get("retry-after")
            if header:
                try:
                    return min(float(header), self.backoff_cap_sec)
                except ValueError:
                    pass
        growth = self.backoff_base_sec * (2 ** (attempt - 1))
        return min(growth, self.backoff_cap_sec)

    async def _pause(self, seconds: float) -> None:
        sleep = self._sleep
        if sleep is None:
            import asyncio

            await asyncio.sleep(seconds)
            return
        await sleep(seconds)

    def _dead_letter(
        self,
        payload: SnapshotMetricPayload,
        body: dict[str, object],
        reason: str,
        attempts: int,
    ) -> None:
        record = {
            "failed_at": datetime.now(timezone.utc).isoformat(),
            "reason": reason,
            "attempts": attempts,
            "url": self.url,
            "payload": body,
        }
        line = json.dumps(record, separators=(",", ":"), ensure_ascii=False)
        logger.error("ingest dead letter camera=%s reason=%s payload=%s", payload.camera_id, reason, line)
        path = self.dead_letter_path
        if path is None:
            return
        try:
            assert_not_media_path(path)
        except PrivacyViolation:
            logger.error("dead letter path %s was refused; the line above is the only copy", path)
            return
        path.parent.mkdir(parents=True, exist_ok=True)
        data = (line + "\n").encode("utf-8")
        with self._file_lock:
            fd = os.open(path, os.O_APPEND | os.O_CREAT | os.O_WRONLY, 0o644)
            try:
                os.write(fd, data)
            finally:
                os.close(fd)
