"""Privacy step between the camera and the ingest client.

The step is ordinary code, not a policy slogan:

* the snapshot is a numpy array in the process
* inference reads it
* the array is overwritten with zeros before this function returns,
  including when inference raises
* the returned value is a `SnapshotMetricPayload`
* face-detection libraries are refused if they have been imported into
  this process
* nothing in this package encodes or saves a frame

`del` only unbinds a local name. The overwrite is what clears pixels that
another reference (the caller, a traceback) could still see. Slice copies
allocated inside SAHI are not kept by this package after `detect` returns;
CPython reclaims them when nothing else references them. This code does not
claim the allocator returns those pages to the OS on the same line.
"""

from __future__ import annotations

import sys
import time
from datetime import datetime, timezone
from pathlib import Path

import numpy as np

from slownib_vision.detector import BaseCrowdDetector
from slownib_vision.roi import mean_confidence, people_per_square_meter, select_inside
from slownib_vision.schemas import TELEMETRY_FIELDS, CameraROI, SnapshotMetricPayload

# Imported into *this* process. A package sitting unused on disk is not a detection.
FACE_MODULES = (
    "face_recognition",
    "insightface",
    "deepface",
    "facenet",
    "facenet_pytorch",
    "mediapipe",
)

MEDIA_SUFFIXES = frozenset(
    {
        ".jpg",
        ".jpeg",
        ".png",
        ".bmp",
        ".webp",
        ".gif",
        ".tif",
        ".tiff",
        ".mp4",
        ".avi",
        ".mkv",
        ".mov",
    }
)


class PrivacyViolation(RuntimeError):
    """The process was about to do something this pipeline does not allow."""


def assert_no_face_runtime() -> None:
    loaded = [name for name in FACE_MODULES if name in sys.modules]
    if loaded:
        raise PrivacyViolation(
            "refusing to count while a face library is loaded in this process: " + ", ".join(loaded)
        )


def assert_not_media_path(path: Path) -> None:
    if path.suffix.lower() in MEDIA_SUFFIXES:
        raise PrivacyViolation(f"refusing to write a media file at {path}")


def scrub_frame(frame: object) -> None:
    """Overwrite pixel data in place when the buffer allows it."""

    if isinstance(frame, np.ndarray) and frame.size and frame.flags.writeable:
        frame.fill(0)


def assert_telemetry_only(payload: SnapshotMetricPayload) -> None:
    data = payload.model_dump()
    if set(data) != TELEMETRY_FIELDS:
        raise PrivacyViolation("payload field set is not the closed telemetry schema")
    for key, value in data.items():
        if isinstance(value, (bytes, bytearray, memoryview, np.ndarray)):
            raise PrivacyViolation(f"{key} carries binary data")


def count_queue(
    frame: np.ndarray,
    camera: CameraROI,
    detector: BaseCrowdDetector,
    *,
    timestamp: datetime | None = None,
) -> SnapshotMetricPayload:
    """Count people inside the corridor, then wipe `frame`."""

    assert_no_face_runtime()
    started = time.perf_counter()
    try:
        detections = detector.detect(frame)
        counted = select_inside(detections, camera.polygon_points)
        head_count = len(counted)
        density = people_per_square_meter(head_count, camera.polygon_points, camera.perspective_scale)
        when = timestamp if timestamp is not None else datetime.now(timezone.utc)
        payload = SnapshotMetricPayload(
            camera_id=camera.camera_id,
            point_id=camera.point_id,
            timestamp=when,
            head_count=head_count,
            density_score=density,
            confidence=mean_confidence(counted),
            inference_ms=(time.perf_counter() - started) * 1000.0,
            model_version=detector.model_version,
        )
        assert_telemetry_only(payload)
        return payload
    finally:
        scrub_frame(frame)
        # Unbind the local name. The caller must drop theirs too; the fill
        # above is what actually clears the buffer they still hold.
        del frame
