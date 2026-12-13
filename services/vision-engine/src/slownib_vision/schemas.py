"""Wire formats for camera configuration and the ingest API.

`SnapshotMetricPayload` is the only object this service emits. It is numeric
telemetry: a count, a density, a confidence, a duration. It has no field for
pixels, a face embedding, or a person identifier.
"""

from __future__ import annotations

import math
from datetime import datetime, timezone
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_serializer, field_validator

from slownib_vision.roi import polygon_area_px

_MAX_POLYGON_POINTS = 64


def _is_real(value: object) -> bool:
    return isinstance(value, (int, float)) and not isinstance(value, bool)


class CameraROI(BaseModel):
    """One queue corridor, drawn once when the camera is mounted.

    `polygon_points` are pixel coordinates on the snapshot this camera
    returns (origin top-left, x to the right, y down). `perspective_scale`
    is meters per pixel on the ground plane, measured from a known distance
    in that same frame. It converts polygon area into square meters for the
    density score. It is not a multiplier on the person count.
    """

    model_config = ConfigDict(extra="forbid", frozen=True)

    camera_id: str = Field(min_length=1, max_length=128)
    point_id: str = Field(min_length=1, max_length=128)
    rtsp_or_snapshot_url: str = Field(min_length=1, max_length=2048)
    polygon_points: list[tuple[float, float]] = Field(min_length=3, max_length=_MAX_POLYGON_POINTS)
    perspective_scale: float = Field(gt=0, le=5)

    @field_validator("camera_id", "point_id")
    @classmethod
    def _nonblank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("must not be blank")
        return value

    @field_validator("rtsp_or_snapshot_url")
    @classmethod
    def _supported_scheme(cls, value: str) -> str:
        if not value.startswith(("rtsp://", "rtsps://", "http://", "https://")):
            raise ValueError("rtsp_or_snapshot_url must be an rtsp(s) or http(s) URL")
        return value

    @field_validator("polygon_points", mode="before")
    @classmethod
    def _pairs(cls, value: object) -> list[tuple[float, float]]:
        if not isinstance(value, (list, tuple)) or len(value) < 3:
            raise ValueError("polygon_points needs at least 3 [x, y] pairs")
        if len(value) > _MAX_POLYGON_POINTS:
            raise ValueError(f"polygon_points is capped at {_MAX_POLYGON_POINTS} points")
        points: list[tuple[float, float]] = []
        for item in value:
            if not isinstance(item, (list, tuple)) or len(item) != 2:
                raise ValueError("each polygon point must be [x, y]")
            x, y = item
            if not _is_real(x) or not _is_real(y):
                raise ValueError("polygon coordinates must be numbers")
            xf, yf = float(x), float(y)
            if not math.isfinite(xf) or not math.isfinite(yf):
                raise ValueError("polygon coordinates must be finite")
            points.append((xf, yf))
        return points

    @field_validator("polygon_points")
    @classmethod
    def _encloses_area(cls, value: list[tuple[float, float]]) -> list[tuple[float, float]]:
        if polygon_area_px(value) <= 0:
            raise ValueError("polygon_points must enclose a non-zero area")
        return value

    @field_validator("perspective_scale", mode="before")
    @classmethod
    def _scale_is_numeric(cls, value: object) -> object:
        if not _is_real(value):
            raise ValueError("perspective_scale must be meters per pixel, a positive number")
        return value


class SnapshotMetricPayload(BaseModel):
    """One count for one camera at one time.

    Field set is closed. Adding an image, a crop, or an embedding is a
    validation error, not a backwards-compatible extension.
    """

    model_config = ConfigDict(extra="forbid", frozen=True, protected_namespaces=())

    camera_id: str = Field(min_length=1, max_length=128)
    point_id: str = Field(min_length=1, max_length=128)
    timestamp: datetime
    head_count: int = Field(ge=0)
    density_score: float = Field(ge=0)
    confidence: float = Field(ge=0, le=1)
    inference_ms: float = Field(ge=0)
    model_version: str = Field(min_length=1, max_length=200)

    @field_validator("camera_id", "point_id", "model_version")
    @classmethod
    def _nonblank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("must not be blank")
        return value

    @field_validator("timestamp")
    @classmethod
    def _aware(cls, value: datetime) -> datetime:
        if value.tzinfo is None or value.utcoffset() is None:
            raise ValueError("timestamp must be timezone-aware")
        return value.astimezone(timezone.utc)

    @field_serializer("timestamp", when_used="json")
    def _timestamp_json(self, value: datetime) -> str:
        # UTC with a Z suffix, independent of the Pydantic version's default.
        text = value.astimezone(timezone.utc).isoformat()
        if text.endswith("+00:00"):
            return text[:-6] + "Z"
        return text

    @field_validator("head_count", mode="before")
    @classmethod
    def _count_is_int(cls, value: object) -> object:
        if isinstance(value, bool) or not isinstance(value, int):
            raise ValueError("head_count must be an integer")
        return value

    @field_validator("density_score", "confidence", "inference_ms", mode="before")
    @classmethod
    def _metric_is_number(cls, value: object) -> object:
        if not _is_real(value):
            raise ValueError("metric must be a finite number")
        number = float(value)
        if not math.isfinite(number):
            raise ValueError("metric must be a finite number")
        return number


TELEMETRY_FIELDS = frozenset(SnapshotMetricPayload.model_fields)


def telemetry_dict(payload: SnapshotMetricPayload) -> dict[str, Any]:
    """JSON-ready body. Datetimes become ISO-8601 strings."""

    data = payload.model_dump(mode="json")
    if set(data) != TELEMETRY_FIELDS:
        raise ValueError("telemetry body does not match the closed field set")
    return data
