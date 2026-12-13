from __future__ import annotations

import json
from pathlib import Path

import httpx
import pytest

from slownib_vision.privacy import PrivacyViolation
from slownib_vision.schemas import TELEMETRY_FIELDS
from tests.helpers import sample_payload

URL = "http://127.0.0.1:8000/api/v1/snapshots/ingest"


class Scripted:
    def __init__(self, steps: list[object]) -> None:
        self.steps = list(steps)
        self.requests: list[httpx.Request] = []

    def __call__(self, request: httpx.Request) -> httpx.Response:
        self.requests.append(request)
        step = self.steps.pop(0)
        if isinstance(step, Exception):
            raise step
        status, headers = step
        return httpx.Response(status, headers=headers, json={"status": "ok"})


async def _post(
    scripted: Scripted,
    *,
    max_retries: int = 5,
    dead_letter: Path | None = None,
    sleeps: list[float] | None = None,
    cap: float = 8.0,
):
    from slownib_vision.ingest_client import IngestClient

    async def sleep(seconds: float) -> None:
        assert sleeps is not None
        sleeps.append(seconds)

    transport = httpx.MockTransport(scripted)
    async with httpx.AsyncClient(transport=transport) as http:
        client = IngestClient(
            URL,
            client=http,
            max_retries=max_retries,
            backoff_base_sec=0.5,
            backoff_cap_sec=cap,
            dead_letter_path=dead_letter,
            sleep=sleep if sleeps is not None else None,
        )
        return await client.post_metric(sample_payload())


def test_post_sends_the_closed_metric(tmp_path) -> None:
    import asyncio

    scripted = Scripted([(200, {})])
    result = asyncio.run(_post(scripted))
    assert result.ok
    assert result.attempts == 1
    assert result.status_code == 200
    request = scripted.requests[0]
    assert request.method == "POST"
    assert str(request.url) == URL
    body = json.loads(request.content)
    assert set(body) == TELEMETRY_FIELDS
    assert body["head_count"] == 4
    assert body["timestamp"] == "2026-12-13T18:00:00Z"
    assert request.headers["idempotency-key"] == "cam-food-pizzamafia:2026-12-13T18:00:00Z"
    assert request.headers["user-agent"].startswith("slownib-vision/")


def test_retries_use_exponential_backoff_then_succeed() -> None:
    import asyncio

    scripted = Scripted([(503, {}), (503, {}), (200, {})])
    sleeps: list[float] = []
    result = asyncio.run(_post(scripted, sleeps=sleeps))
    assert result.ok
    assert result.attempts == 3
    assert sleeps == [0.5, 1.0]
    assert len(scripted.requests) == 3


def test_exhausted_retries_write_a_jsonl_dead_letter(tmp_path) -> None:
    import asyncio

    scripted = Scripted([(500, {}), httpx.ConnectError("down"), (500, {})])
    sleeps: list[float] = []
    path = tmp_path / "dead-letter.jsonl"
    result = asyncio.run(_post(scripted, max_retries=3, dead_letter=path, sleeps=sleeps))
    assert not result.ok
    assert result.attempts == 3
    assert sleeps == [0.5, 1.0]
    lines = path.read_text(encoding="utf-8").splitlines()
    assert len(lines) == 1
    record = json.loads(lines[0])
    assert record["attempts"] == 3
    assert record["url"] == URL
    assert set(record["payload"]) == TELEMETRY_FIELDS
    assert "jpeg" not in lines[0].lower()
    assert "image" not in record["payload"]


def test_client_error_is_not_retried(tmp_path) -> None:
    import asyncio

    scripted = Scripted([(422, {})])
    sleeps: list[float] = []
    path = tmp_path / "dead-letter.jsonl"
    result = asyncio.run(_post(scripted, dead_letter=path, sleeps=sleeps))
    assert not result.ok
    assert result.attempts == 1
    assert result.status_code == 422
    assert sleeps == []
    assert len(scripted.requests) == 1
    assert json.loads(path.read_text(encoding="utf-8"))["reason"] == "HTTP 422"


def test_retry_after_is_honoured_and_capped() -> None:
    import asyncio

    scripted = Scripted([(429, {"retry-after": "2.5"}), (200, {})])
    sleeps: list[float] = []
    result = asyncio.run(_post(scripted, sleeps=sleeps))
    assert result.ok
    assert sleeps == [2.5]

    scripted = Scripted([(429, {"retry-after": "100"}), (200, {})])
    sleeps = []
    result = asyncio.run(_post(scripted, sleeps=sleeps, cap=8.0))
    assert result.ok
    assert sleeps == [8.0]


def test_dead_letter_path_cannot_be_a_media_file(tmp_path) -> None:
    from slownib_vision.ingest_client import IngestClient

    with pytest.raises(PrivacyViolation):
        IngestClient(URL, dead_letter_path=tmp_path / "frame.jpg")
