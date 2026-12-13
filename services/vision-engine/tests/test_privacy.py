from __future__ import annotations

import sys
import types
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import pytest

from slownib_vision.detector import BaseCrowdDetector, Detection, MockDetector
from slownib_vision.privacy import (
    FACE_MODULES,
    PrivacyViolation,
    assert_no_face_runtime,
    assert_not_media_path,
    count_queue,
    scrub_frame,
)
from slownib_vision.schemas import TELEMETRY_FIELDS
from tests.helpers import sample_camera

SERVICE_ROOT = Path(__file__).resolve().parents[1]
BANNED_CLAIMS = ("11.8%", "~4%", "<0.1s", "GDPR by design")
BANNED_CALLS = ("cv2.imwrite", "cv2.VideoWriter", "cv2.imencode", "import face_recognition", "import insightface")


class ExplodingDetector(BaseCrowdDetector):
    @property
    def model_version(self) -> str:
        return "mock"

    def detect(self, frame: np.ndarray) -> list[Detection]:
        raise RuntimeError("inference failed")


def test_count_overwrites_the_frame_and_emits_telemetry() -> None:
    frame = np.full((320, 240, 3), 9, dtype=np.uint8)
    inside = Detection(40, 80, 80, 180, 0.5, 0)
    outside = Detection(40, 0, 80, 40, 0.99, 0)
    when = datetime(2026, 8, 1, 15, 30, tzinfo=timezone.utc)
    payload = count_queue(frame, sample_camera(), MockDetector([inside, outside]), timestamp=when)
    assert np.all(frame == 0)
    assert payload.head_count == 1
    assert payload.confidence == pytest.approx(0.5)
    assert payload.density_score == pytest.approx(0.01)
    assert payload.timestamp == when
    assert payload.model_version == "mock"
    assert set(payload.model_dump()) == TELEMETRY_FIELDS
    assert payload.inference_ms >= 0


def test_failure_still_overwrites_the_frame() -> None:
    frame = np.full((16, 16, 3), 7, dtype=np.uint8)
    with pytest.raises(RuntimeError, match="inference failed"):
        count_queue(frame, sample_camera(), ExplodingDetector())
    assert np.all(frame == 0)


def test_loaded_face_library_is_refused(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setitem(sys.modules, "insightface", types.ModuleType("insightface"))
    frame = np.zeros((16, 16, 3), dtype=np.uint8)
    with pytest.raises(PrivacyViolation, match="insightface"):
        count_queue(frame, sample_camera(), MockDetector())
    assert np.all(frame == 0)
    with pytest.raises(PrivacyViolation):
        assert_no_face_runtime()


def test_media_paths_are_refused() -> None:
    for suffix in (".jpg", ".png", ".mp4", ".JPEG"):
        with pytest.raises(PrivacyViolation):
            assert_not_media_path(Path(f"captures/frame{suffix}"))
    assert_not_media_path(Path("var/dead-letter.jsonl"))


def test_scrub_is_a_no_op_on_non_arrays() -> None:
    scrub_frame(None)
    scrub_frame(b"not a frame")


def test_sources_do_not_write_images_or_invent_accuracy() -> None:
    files = list((SERVICE_ROOT / "src").rglob("*.py"))
    files.append(SERVICE_ROOT / "README.md")
    blob = "\n".join(path.read_text(encoding="utf-8") for path in files)
    for claim in BANNED_CLAIMS:
        assert claim not in blob
    for call in BANNED_CALLS:
        assert call not in blob
    assert set(FACE_MODULES) >= {"insightface", "face_recognition", "deepface"}
