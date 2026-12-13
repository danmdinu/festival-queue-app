from __future__ import annotations

from datetime import datetime, timezone
from pathlib import Path

from slownib_vision.schemas import CameraROI, SnapshotMetricPayload

EXAMPLE_CONFIG = Path(__file__).resolve().parents[1] / "config" / "cameras.nibiru.example.json"

# Axis-aligned corridor. Area is 200 * 200 = 40000 px.
CORRIDOR = [(0.0, 100.0), (200.0, 100.0), (200.0, 300.0), (0.0, 300.0)]

SETTING_ENV = (
    "CAMERA_CONFIG_PATH",
    "API_INGEST_URL",
    "SNAPSHOT_INTERVAL_SEC",
    "YOLO_MODEL_PATH",
    "SAHI_SLICE_HEIGHT",
    "SAHI_SLICE_WIDTH",
    "SAHI_OVERLAP_RATIO",
    "CONFIDENCE_THRESHOLD",
    "VISION_DEVICE",
    "SAHI_BATCH_SIZE",
    "INGEST_MAX_RETRIES",
    "INGEST_BACKOFF_BASE_SEC",
    "INGEST_BACKOFF_CAP_SEC",
    "DEAD_LETTER_PATH",
)


def sample_camera(**overrides: object) -> CameraROI:
    data: dict[str, object] = {
        "camera_id": "cam-food-pizzamafia",
        "point_id": "food-pizzamafia",
        "rtsp_or_snapshot_url": "http://192.0.2.11/snapshot.jpg",
        "polygon_points": CORRIDOR,
        "perspective_scale": 0.05,
    }
    data.update(overrides)
    return CameraROI.model_validate(data)


def sample_payload(**overrides: object) -> SnapshotMetricPayload:
    data: dict[str, object] = {
        "camera_id": "cam-food-pizzamafia",
        "point_id": "food-pizzamafia",
        "timestamp": datetime(2026, 12, 13, 18, 0, tzinfo=timezone.utc),
        "head_count": 4,
        "density_score": 0.08,
        "confidence": 0.62,
        "inference_ms": 12.5,
        "model_version": "mock",
    }
    data.update(overrides)
    return SnapshotMetricPayload.model_validate(data)
