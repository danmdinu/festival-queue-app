"""Snapshot loop.

Each round, every camera is fetched together. Inference on the shared
detector runs one camera at a time: YOLO11x is one set of weights, and two
overlapping forward passes on one GPU are a good way to run out of memory.
Posts to the ingest API happen after the frame has been wiped, and they are
allowed to overlap.

The gap between rounds is `interval_sec` minus the time the round took,
and `interval_sec` has to sit in [15, 30]. One RTSP read is one frame;
the capture is closed before the next camera is inferred. This is not a
30 fps decode.
"""

from __future__ import annotations

import asyncio
import logging
import time
from collections.abc import Awaitable, Callable, Sequence
from typing import TypeAlias

import cv2
import httpx
import numpy as np

from slownib_vision import USER_AGENT
from slownib_vision.detector import BaseCrowdDetector
from slownib_vision.ingest_client import IngestClient
from slownib_vision.privacy import count_queue, scrub_frame
from slownib_vision.schemas import CameraROI

logger = logging.getLogger(__name__)

MAX_SNAPSHOT_BYTES = 20 * 1024 * 1024

Clock: TypeAlias = Callable[[], float]
Sleep: TypeAlias = Callable[[float], Awaitable[None]]
Capture: TypeAlias = Callable[[str], Awaitable[np.ndarray]]


class SnapshotCaptureError(RuntimeError):
    def __init__(self, url: str, reason: str) -> None:
        self.url = url
        self.reason = reason
        super().__init__(f"{url}: {reason}")


def grab_rtsp_frame(url: str) -> np.ndarray:
    """Open the stream, read a single frame, release it."""

    api = getattr(cv2, "CAP_FFMPEG", 0)
    cap = cv2.VideoCapture(url, api)
    try:
        for prop_name, value in (
            ("CAP_PROP_OPEN_TIMEOUT_MSEC", 8000),
            ("CAP_PROP_READ_TIMEOUT_MSEC", 8000),
            ("CAP_PROP_BUFFERSIZE", 1),
        ):
            prop = getattr(cv2, prop_name, None)
            if prop is not None:
                cap.set(prop, value)
        if not cap.isOpened():
            raise SnapshotCaptureError(url, "RTSP stream did not open")
        # One read. A second read would be the start of a video decode.
        ok, frame = cap.read()
        if not ok or not isinstance(frame, np.ndarray):
            raise SnapshotCaptureError(url, "RTSP stream returned no frame")
        return frame
    finally:
        cap.release()


def _reject_content_type(url: str, content_type: str | None) -> None:
    if not content_type:
        return
    major = content_type.split(";", 1)[0].strip().lower()
    if major.startswith("image/") or major == "application/octet-stream":
        return
    raise SnapshotCaptureError(url, f"refusing non-image content-type {major}")


async def capture_snapshot(
    url: str,
    *,
    client: httpx.AsyncClient | None = None,
    rtsp_grab: Callable[[str], np.ndarray] | None = None,
    max_bytes: int = MAX_SNAPSHOT_BYTES,
) -> np.ndarray:
    if url.startswith(("rtsp://", "rtsps://")):
        grab = rtsp_grab or grab_rtsp_frame
        return await asyncio.to_thread(grab, url)
    if not url.startswith(("http://", "https://")):
        raise SnapshotCaptureError(url, "unsupported url scheme")

    close = False
    if client is None:
        client = httpx.AsyncClient(timeout=httpx.Timeout(15.0, connect=5.0), follow_redirects=False)
        close = True
    try:
        async with client.stream(
            "GET",
            url,
            follow_redirects=False,
            headers={"user-agent": USER_AGENT},
        ) as response:
            if response.status_code != 200:
                await response.aread()
                raise SnapshotCaptureError(url, f"HTTP {response.status_code}")
            _reject_content_type(url, response.headers.get("content-type"))
            declared = response.headers.get("content-length")
            if declared:
                try:
                    if int(declared) > max_bytes:
                        raise SnapshotCaptureError(url, f"snapshot exceeds {max_bytes} bytes")
                except ValueError:
                    pass
            parts: list[bytes] = []
            total = 0
            async for chunk in response.aiter_bytes():
                total += len(chunk)
                if total > max_bytes:
                    raise SnapshotCaptureError(url, f"snapshot exceeds {max_bytes} bytes")
                parts.append(chunk)
        raw = b"".join(parts)
        buffer = np.frombuffer(raw, dtype=np.uint8)
        frame = cv2.imdecode(buffer, cv2.IMREAD_COLOR)
        if frame is None:
            raise SnapshotCaptureError(url, "body is not a decodable image")
        return frame
    finally:
        if close:
            await client.aclose()


async def run_snapshot_loop(
    cameras: Sequence[CameraROI],
    *,
    detector: BaseCrowdDetector,
    ingest: IngestClient,
    interval_sec: float,
    capture: Capture | None = None,
    sleep: Sleep | None = None,
    clock: Clock | None = None,
    stop_event: asyncio.Event | None = None,
    max_ticks: int | None = None,
    http_client: httpx.AsyncClient | None = None,
) -> None:
    if not 15 <= float(interval_sec) <= 30:
        raise ValueError("snapshot interval must be between 15 and 30 seconds")
    if max_ticks is not None and max_ticks < 1:
        raise ValueError("max_ticks must be >= 1")
    if not cameras:
        logger.warning("no cameras configured; snapshot loop exiting")
        return

    sleep_fn = sleep or asyncio.sleep
    clock_fn = clock or time.monotonic
    stop = stop_event or asyncio.Event()
    infer_lock = asyncio.Lock()

    async def grab(url: str) -> np.ndarray:
        if capture is not None:
            return await capture(url)
        return await capture_snapshot(url, client=http_client)

    ticks = 0
    while not stop.is_set():
        started = clock_fn()
        await asyncio.gather(
            *(
                _snapshot_one(camera, detector=detector, ingest=ingest, grab=grab, infer_lock=infer_lock)
                for camera in cameras
            )
        )
        ticks += 1
        if max_ticks is not None and ticks >= max_ticks:
            return
        if stop.is_set():
            return
        elapsed = clock_fn() - started
        remaining = float(interval_sec) - elapsed
        if remaining <= 0:
            logger.warning(
                "snapshot round took %.1fs, longer than the %.1fs interval; starting the next round",
                elapsed,
                interval_sec,
            )
            continue
        await _pause(stop, remaining, sleep_fn)


async def _snapshot_one(
    camera: CameraROI,
    *,
    detector: BaseCrowdDetector,
    ingest: IngestClient,
    grab: Capture,
    infer_lock: asyncio.Lock,
) -> None:
    frame: np.ndarray | None = None
    try:
        frame = await grab(camera.rtsp_or_snapshot_url)
        async with infer_lock:
            payload = await asyncio.to_thread(count_queue, frame, camera, detector)
        result = await ingest.post_metric(payload)
        if result.ok:
            logger.info(
                "snapshot camera=%s point=%s heads=%d density=%.4f confidence=%.3f inference_ms=%.1f model=%s",
                payload.camera_id,
                payload.point_id,
                payload.head_count,
                payload.density_score,
                payload.confidence,
                payload.inference_ms,
                payload.model_version,
            )
        else:
            logger.error(
                "ingest failed camera=%s attempts=%d status=%s",
                camera.camera_id,
                result.attempts,
                result.status_code,
            )
    except Exception:
        logger.exception("snapshot failed camera=%s", camera.camera_id)
    finally:
        if frame is not None:
            scrub_frame(frame)
            del frame


async def _pause(stop: asyncio.Event, seconds: float, sleep_fn: Sleep) -> None:
    # Test doubles record the delay and return. The production sleep races
    # the stop event so SIGTERM does not wait out the rest of the interval.
    if sleep_fn is not asyncio.sleep:
        await sleep_fn(seconds)
        return
    try:
        await asyncio.wait_for(stop.wait(), timeout=seconds)
    except TimeoutError:
        return
