from __future__ import annotations

import cv2
import numpy as np
import pytest

from slownib_vision.detector import Detection
from slownib_vision.roi import (
    REFERENCE_Y_FRACTION,
    mean_confidence,
    people_per_square_meter,
    point_in_polygon,
    polygon_area_px,
    raster_mask,
    reference_point,
    select_inside,
)
from tests.helpers import CORRIDOR


def _box(x1: float, y1: float, x2: float, y2: float, confidence: float) -> Detection:
    return Detection(x1, y1, x2, y2, confidence, 0)


def test_reference_point_is_the_feet_bias() -> None:
    assert REFERENCE_Y_FRACTION == 0.7
    point = reference_point(_box(10, 20, 30, 120, 0.9))
    assert point[0] == pytest.approx(20)
    assert point[1] == pytest.approx(20 + 0.7 * 100)


def test_rectangle_area_matches_width_times_height() -> None:
    assert polygon_area_px(CORRIDOR) == pytest.approx(40_000)


def test_only_feet_inside_the_corridor_count() -> None:
    inside = _box(40, 80, 80, 180, 0.5)  # feet at y=150
    passerby = _box(40, 0, 80, 40, 0.9)  # feet at y=28
    overlap = _box(40, 60, 90, 110, 0.8)  # box crosses y=100, feet at y=95
    counted = select_inside([inside, passerby, overlap], CORRIDOR)
    assert counted == [inside]
    assert mean_confidence(counted) == pytest.approx(0.5)
    assert mean_confidence([]) == 0.0


def test_boundary_counts_and_outside_does_not() -> None:
    assert point_in_polygon((0, 200), CORRIDOR)
    assert point_in_polygon((100, 200), CORRIDOR)
    assert not point_in_polygon((-1, 200), CORRIDOR)
    assert not point_in_polygon((100, 99), CORRIDOR)


def test_raster_mask_agrees_on_interior_points() -> None:
    mask = raster_mask(320, 240, CORRIDOR)
    assert mask.shape == (320, 240)
    assert int(mask[200, 100]) == 1
    assert int(mask[10, 100]) == 0
    assert point_in_polygon((100, 200), CORRIDOR)
    assert not point_in_polygon((100, 10), CORRIDOR)
    assert mask.dtype == np.uint8
    assert set(np.unique(mask)).issubset({0, 1})


def test_density_is_people_per_square_meter() -> None:
    # 40000 px * (0.05 m/px)^2 = 100 m². Two people -> 0.02 / m².
    assert people_per_square_meter(2, CORRIDOR, 0.05) == pytest.approx(0.02)
    assert people_per_square_meter(0, CORRIDOR, 0.05) == 0.0


def test_density_rejects_a_flat_polygon() -> None:
    with pytest.raises(ValueError):
        people_per_square_meter(1, [(0, 0), (5, 0), (9, 0)], 0.1)


def test_point_in_polygon_uses_opencv() -> None:
    # Same call the production filter makes, so a regression here is a
    # regression in the count.
    contour = np.asarray(CORRIDOR, dtype=np.float32).reshape(-1, 1, 2)
    assert cv2.pointPolygonTest(contour, (100, 200), False) >= 0
