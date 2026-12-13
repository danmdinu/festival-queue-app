"""Queue-corridor geometry.

A person counts only when the reference point of their box lies inside the
polygon drawn at install time. The reference point is the horizontal centre
of the box, 70% of the way from the top edge to the bottom edge — nearer the
feet than the head on a standing figure. A box that merely overlaps the
corridor does not count, so people walking past the rope stay out of the
queue total.

Density is `head_count / area_m2`. Area in square meters is the polygon's
pixel area times `perspective_scale` squared. `perspective_scale` is meters
per pixel on the ground. The count itself is not multiplied by anything.
"""

from __future__ import annotations

from collections.abc import Sequence

import cv2
import numpy as np

from slownib_vision.detector import Detection

# Fraction down the box (top = 0, bottom = 1) used as the standing point.
REFERENCE_Y_FRACTION = 0.7


def _contour(polygon: Sequence[Sequence[float]]) -> np.ndarray:
    points = np.asarray(polygon, dtype=np.float32)
    if points.ndim != 2 or points.shape[1] != 2 or len(points) < 3:
        raise ValueError("polygon needs at least 3 [x, y] points")
    return points.reshape(-1, 1, 2)


def polygon_area_px(polygon: Sequence[Sequence[float]]) -> float:
    """Absolute polygon area in pixels, via OpenCV's contour area."""

    return float(abs(cv2.contourArea(_contour(polygon))))


def reference_point(detection: Detection) -> tuple[float, float]:
    x = (detection.x1 + detection.x2) / 2.0
    y = detection.y1 + REFERENCE_Y_FRACTION * (detection.y2 - detection.y1)
    return (x, y)


def point_in_polygon(point: tuple[float, float], polygon: Sequence[Sequence[float]]) -> bool:
    """True when `point` is inside the polygon or on its boundary.

    `cv2.pointPolygonTest` returns a positive value inside, 0 on the edge,
    and a negative value outside.
    """

    result = cv2.pointPolygonTest(_contour(polygon), (float(point[0]), float(point[1])), False)
    return float(result) >= 0


def raster_mask(height: int, width: int, polygon: Sequence[Sequence[float]]) -> np.ndarray:
    """Binary mask, 1 inside the polygon. Useful to check the corridor visually.

    The count uses `point_in_polygon`, not this raster. Raster edges can
    differ by a pixel from the geometric test; compare them on interior points.
    """

    if height < 1 or width < 1:
        raise ValueError("mask dimensions must be positive")
    mask = np.zeros((height, width), dtype=np.uint8)
    contour = np.asarray(polygon, dtype=np.int32).reshape(-1, 1, 2)
    cv2.fillPoly(mask, [contour], 1)
    return mask


def select_inside(
    detections: Sequence[Detection],
    polygon: Sequence[Sequence[float]],
) -> list[Detection]:
    return [detection for detection in detections if point_in_polygon(reference_point(detection), polygon)]


def mean_confidence(detections: Sequence[Detection]) -> float:
    """Mean score of the boxes that were counted. 0 when the corridor is empty."""

    if not detections:
        return 0.0
    return float(sum(detection.confidence for detection in detections) / len(detections))


def people_per_square_meter(
    head_count: int,
    polygon: Sequence[Sequence[float]],
    meters_per_pixel: float,
) -> float:
    if head_count < 0:
        raise ValueError("head_count must be >= 0")
    if meters_per_pixel <= 0:
        raise ValueError("perspective_scale must be meters per pixel and > 0")
    area_m2 = polygon_area_px(polygon) * (meters_per_pixel ** 2)
    if area_m2 <= 0:
        raise ValueError("queue polygon has no area")
    return head_count / area_m2
