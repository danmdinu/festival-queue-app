from __future__ import annotations

import json
from datetime import datetime, timedelta, timezone

import pytest
from pydantic import ValidationError

from slownib_vision.config import VisionSettings, load_cameras
from slownib_vision.schemas import TELEMETRY_FIELDS, telemetry_dict
from tests.helpers import EXAMPLE_CONFIG, sample_camera, sample_payload

NIBIRU_POINTS = {
    "cam-food-pizzamafia": ("food-pizzamafia", "Pizza Mafia · Music Spot"),
    "cam-food-lamici": ("food-lamici", "La Mici · Food Corner Nord"),
    "cam-bar-arena": ("bar-arena", "Bar NIBIRU Arena"),
    "cam-gate-sud": ("gate-sud", "Acces Sud"),
    "cam-gate-nord": ("gate-nord", "Acces Nord"),
}


def test_settings_defaults_match_the_benchmarked_configuration() -> None:
    settings = VisionSettings()
    assert settings.snapshot_interval_sec == 20
    assert settings.yolo_model_path == "yolo11x.pt"
    assert settings.sahi_slice_height == 640
    assert settings.sahi_slice_width == 640
    assert settings.sahi_overlap_ratio == 0.25
    assert settings.confidence_threshold == 0.25
    assert settings.api_ingest_url.endswith("/api/v1/snapshots/ingest")
    assert settings.vision_device == "cpu"


def test_interval_is_clamped_to_the_snapshot_window() -> None:
    VisionSettings(snapshot_interval_sec=15)
    VisionSettings(snapshot_interval_sec=30)
    with pytest.raises(ValidationError):
        VisionSettings(snapshot_interval_sec=14.9)
    with pytest.raises(ValidationError):
        VisionSettings(snapshot_interval_sec=31)


def test_settings_read_environment(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("YOLO_MODEL_PATH", "custom.pt")
    monkeypatch.setenv("CONFIDENCE_THRESHOLD", "0.4")
    monkeypatch.setenv("SAHI_OVERLAP_RATIO", "0.2")
    settings = VisionSettings()
    assert settings.yolo_model_path == "custom.pt"
    assert settings.confidence_threshold == 0.4
    assert settings.sahi_overlap_ratio == 0.2


def test_example_config_lists_the_nibiru_2026_points() -> None:
    document = json.loads(EXAMPLE_CONFIG.read_text(encoding="utf-8"))
    cameras = load_cameras(EXAMPLE_CONFIG)
    assert len(cameras) == 5
    by_id = {camera.camera_id: camera for camera in cameras}
    assert set(by_id) == set(NIBIRU_POINTS)
    for camera_id, (point_id, label) in NIBIRU_POINTS.items():
        assert by_id[camera_id].point_id == point_id
        assert document["points"][camera_id] == label
        assert by_id[camera_id].perspective_scale == 0.02
    assert by_id["cam-bar-arena"].rtsp_or_snapshot_url.startswith("rtsp://")


def test_camera_rejects_closed_schema_violations() -> None:
    with pytest.raises(ValidationError):
        sample_camera(polygon_points=[[0, 0], [1, 1]])
    with pytest.raises(ValidationError):
        sample_camera(polygon_points=[[0, 0], [10, 0], [20, 0]])
    with pytest.raises(ValidationError):
        sample_camera(perspective_scale=0)
    with pytest.raises(ValidationError):
        sample_camera(rtsp_or_snapshot_url="ftp://192.0.2.11/snap")
    with pytest.raises(ValidationError):
        sample_camera(label="Pizza Mafia")
    with pytest.raises(ValidationError):
        sample_camera(polygon_points=[[0, 0], [10, 0], [10, float("nan")]])


def test_payload_is_closed_numeric_telemetry() -> None:
    payload = sample_payload()
    body = telemetry_dict(payload)
    assert set(body) == TELEMETRY_FIELDS
    assert body["timestamp"] == "2026-12-13T18:00:00Z"
    assert isinstance(body["head_count"], int)
    with pytest.raises(ValidationError):
        sample_payload(head_count=-1)
    with pytest.raises(ValidationError):
        sample_payload(head_count="4")
    with pytest.raises(ValidationError):
        sample_payload(head_count=True)
    with pytest.raises(ValidationError):
        sample_payload(head_count=1.5)
    with pytest.raises(ValidationError):
        sample_payload(confidence=1.1)
    with pytest.raises(ValidationError):
        sample_payload(timestamp=datetime(2026, 12, 13, 18, 0))
    with pytest.raises(ValidationError):
        sample_payload(embedding=[0.1, 0.2])
    with pytest.raises(ValidationError):
        sample_payload(image_jpeg=b"\xff\xd8")


def test_timestamp_is_normalised_to_utc() -> None:
    zone = timezone(timedelta(hours=2))
    payload = sample_payload(timestamp=datetime(2026, 6, 1, 12, 0, tzinfo=zone))
    assert payload.timestamp == datetime(2026, 6, 1, 10, 0, tzinfo=timezone.utc)


def test_duplicate_camera_id_is_rejected(tmp_path) -> None:
    camera = sample_camera().model_dump(mode="json")
    path = tmp_path / "cameras.json"
    path.write_text(json.dumps({"cameras": [camera, camera]}), encoding="utf-8")
    with pytest.raises(ValueError, match="duplicate camera_id"):
        load_cameras(path)


def test_invalid_json_is_rejected(tmp_path) -> None:
    path = tmp_path / "cameras.json"
    path.write_text("{", encoding="utf-8")
    with pytest.raises(ValueError, match="not valid JSON"):
        load_cameras(path)
