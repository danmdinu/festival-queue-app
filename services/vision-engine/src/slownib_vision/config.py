"""Process settings and the camera-config loader.

Environment variables use the field name in upper case (`YOLO_MODEL_PATH`,
`SNAPSHOT_INTERVAL_SEC`, …). The snapshot interval is clamped to 15–30
seconds: that is the operating window of this service.
"""

from __future__ import annotations

import json
from pathlib import Path

from pydantic import Field, ValidationError, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

from slownib_vision.schemas import CameraROI

# config.py lives at src/slownib_vision/config.py, so parents[2] is the
# service root in a source checkout. An installed copy falls through to the
# path the operator passed.
SERVICE_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_CAMERA_CONFIG = Path("config/cameras.nibiru.example.json")


class VisionSettings(BaseSettings):
    model_config = SettingsConfigDict(
        extra="ignore",
        case_sensitive=False,
        env_file=None,
    )

    camera_config_path: Path = DEFAULT_CAMERA_CONFIG
    api_ingest_url: str = "http://127.0.0.1:8000/api/v1/snapshots/ingest"
    snapshot_interval_sec: float = Field(default=20, ge=15, le=30)
    yolo_model_path: str = "yolo11x.pt"
    sahi_slice_height: int = Field(default=640, ge=32, le=4096)
    sahi_slice_width: int = Field(default=640, ge=32, le=4096)
    sahi_overlap_ratio: float = Field(default=0.25, ge=0, lt=1)
    confidence_threshold: float = Field(default=0.25, ge=0, le=1)
    vision_device: str = "cpu"
    sahi_batch_size: int = Field(default=1, ge=1, le=32)
    ingest_max_retries: int = Field(default=5, ge=1, le=10)
    ingest_backoff_base_sec: float = Field(default=0.5, gt=0, le=60)
    ingest_backoff_cap_sec: float = Field(default=8.0, gt=0, le=120)
    dead_letter_path: Path | None = None

    @field_validator("api_ingest_url")
    @classmethod
    def _http_url(cls, value: str) -> str:
        if not value.startswith(("http://", "https://")):
            raise ValueError("API_INGEST_URL must be an http(s) URL")
        return value

    @field_validator("yolo_model_path", "vision_device")
    @classmethod
    def _nonblank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("must not be blank")
        return value


def resolve_config_path(path: Path) -> Path:
    if path.is_file():
        return path
    sibling = SERVICE_ROOT / path
    if sibling.is_file():
        return sibling
    raise FileNotFoundError(path)


def load_cameras(path: Path) -> list[CameraROI]:
    """Load and validate every camera. Duplicate ids are an error."""

    path = resolve_config_path(path)
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        raise ValueError(f"{path} is not valid JSON") from exc

    if isinstance(data, dict):
        raw = data.get("cameras")
    elif isinstance(data, list):
        raw = data
    else:
        raise ValueError(f"{path} must be a camera list or an object with 'cameras'")
    if not isinstance(raw, list) or not raw:
        raise ValueError(f"{path} contains no cameras")

    cameras: list[CameraROI] = []
    seen: set[str] = set()
    for index, item in enumerate(raw):
        try:
            camera = CameraROI.model_validate(item)
        except ValidationError as exc:
            raise ValueError(f"{path} camera[{index}] is invalid: {exc}") from exc
        if camera.camera_id in seen:
            raise ValueError(f"duplicate camera_id {camera.camera_id} in {path}")
        seen.add(camera.camera_id)
        cameras.append(camera)
    return cameras
