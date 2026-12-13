"""Person detector.

`Yolo11xSahiDetector` is the production path: Ultralytics YOLO11x
(`yolo11x.pt` by default), COCO class 0 (`person`), sliced with SAHI so
people who are small in a wide festival frame are scored at the window's
own scale. A full-frame pass stays on, which is SAHI's
`perform_standard_pred`, so a person larger than one window is not dropped.
SAHI merges the overlapping windows (GREEDYNMM, intersection-over-smaller).

`MockDetector` returns scripted boxes. Unit tests and `--mock` use it so
CI never downloads weights and never needs a GPU.

SAHI's Ultralytics adapter has no class filter argument. Class 0 is kept
here, after the merge.
"""

from __future__ import annotations

import logging
import math
from abc import ABC, abstractmethod
from dataclasses import dataclass
from pathlib import Path

import numpy as np

logger = logging.getLogger(__name__)

# COCO detection index for "person" on the official YOLO11 checkpoints.
PERSON_CLASS_ID = 0


@dataclass(frozen=True, slots=True)
class Detection:
    x1: float
    y1: float
    x2: float
    y2: float
    confidence: float
    class_id: int = PERSON_CLASS_ID

    def __post_init__(self) -> None:
        for name in ("x1", "y1", "x2", "y2", "confidence"):
            value = getattr(self, name)
            if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(float(value)):
                raise ValueError(f"{name} must be a finite number")
        if self.x2 <= self.x1 or self.y2 <= self.y1:
            raise ValueError("box must have positive area")
        if isinstance(self.class_id, bool) or not isinstance(self.class_id, int) or self.class_id < 0:
            raise ValueError("class_id must be an integer >= 0")


class BaseCrowdDetector(ABC):
    @property
    @abstractmethod
    def model_version(self) -> str:
        """Short identifier stored on every metric this detector produces."""

    @abstractmethod
    def detect(self, frame: np.ndarray) -> list[Detection]:
        """Person boxes in pixel coordinates of `frame`.

        `frame` is an OpenCV BGR uint8 image, H×W×3. Implementations must
        not keep a reference to it.
        """


def require_bgr_frame(frame: object) -> np.ndarray:
    if not isinstance(frame, np.ndarray):
        raise TypeError("frame must be a numpy array")
    if frame.ndim != 3 or frame.shape[2] != 3:
        raise ValueError(f"frame must be HxWx3, got shape {getattr(frame, 'shape', None)}")
    if frame.dtype != np.uint8:
        raise ValueError("frame must be uint8")
    if frame.shape[0] < 2 or frame.shape[1] < 2:
        raise ValueError("frame is too small")
    return frame


def resolve_weights(model_path: str) -> str:
    """Return a path YOLO can open.

    An existing file is returned as an absolute path. A bare checkpoint
    name such as `yolo11x.pt` is returned unchanged: that is the name
    Ultralytics loads from the working directory or from its own cache.
    A relative or absolute path that is not a file is an error. This
    function does not download anything.
    """

    path = Path(model_path).expanduser()
    if path.is_file():
        return str(path.resolve())
    if path.parent == Path("."):
        return path.name
    raise FileNotFoundError(
        f"YOLO weights not found at {model_path}. "
        "Mount the checkpoint, or set YOLO_MODEL_PATH to a bare Ultralytics name such as yolo11x.pt."
    )


class MockDetector(BaseCrowdDetector):
    """Fixed boxes, ignoring pixel values. For tests and `--mock`."""

    def __init__(self, boxes: list[Detection] | tuple[Detection, ...] | None = None, *, model_version: str = "mock") -> None:
        self._boxes = tuple(boxes or ())
        self._model_version = model_version

    @property
    def model_version(self) -> str:
        return self._model_version

    def detect(self, frame: np.ndarray) -> list[Detection]:
        require_bgr_frame(frame)
        return list(self._boxes)


class Yolo11xSahiDetector(BaseCrowdDetector):
    def __init__(
        self,
        model_path: str = "yolo11x.pt",
        *,
        confidence_threshold: float = 0.25,
        slice_height: int = 640,
        slice_width: int = 640,
        overlap_ratio: float = 0.25,
        device: str = "cpu",
        batch_size: int = 1,
    ) -> None:
        if not model_path.strip():
            raise ValueError("model_path must not be blank")
        if not 0 <= confidence_threshold <= 1:
            raise ValueError("confidence_threshold must be in [0, 1]")
        if slice_height < 32 or slice_width < 32:
            raise ValueError("slice dimensions must be at least 32")
        if not 0 <= overlap_ratio < 1:
            raise ValueError("overlap_ratio must be in [0, 1)")
        if batch_size < 1:
            raise ValueError("batch_size must be >= 1")
        if not device.strip():
            raise ValueError("device must not be blank")
        self.model_path = model_path
        self.confidence_threshold = float(confidence_threshold)
        self.slice_height = int(slice_height)
        self.slice_width = int(slice_width)
        self.overlap_ratio = float(overlap_ratio)
        self.device = device
        self.batch_size = int(batch_size)
        self._yolo: object | None = None
        self._detection_model: object | None = None
        self._resolved_weights: str | None = None

    @property
    def model_version(self) -> str:
        name = Path(self.model_path).name
        return (
            f"{name}+sahi/{self.slice_height}x{self.slice_width}"
            f"/ov{self.overlap_ratio:g}/conf{self.confidence_threshold:g}"
        )

    def load(self) -> None:
        """Construct one YOLO11x and hand that instance to SAHI.

        `AutoDetectionModel.from_pretrained(..., model=yolo)` uses the
        instance we already built. Passing `model` means SAHI does not
        construct a second copy of the checkpoint.
        """

        if self._yolo is not None and self._detection_model is not None:
            return
        resolved = resolve_weights(self.model_path)
        try:
            from sahi import AutoDetectionModel
            from ultralytics import YOLO
        except ImportError as exc:
            raise ImportError(
                "Yolo11xSahiDetector requires the ultralytics and sahi packages. "
                "Install services/vision-engine/requirements.txt. Tests should use MockDetector."
            ) from exc

        yolo = YOLO(resolved)
        names = getattr(yolo, "names", None) or {}
        label = names.get(0, names.get("0"))
        if label is not None and str(label).lower() != "person":
            raise RuntimeError(
                f"class 0 on {resolved} is {label!r}, not COCO 'person'. "
                "This engine counts people and will not run a checkpoint whose class 0 is something else."
            )
        if hasattr(yolo, "to") and resolved.endswith(".pt"):
            yolo.to(self.device)

        image_size = max(self.slice_height, self.slice_width)
        if self.slice_height != self.slice_width:
            logger.warning(
                "slice is %sx%s; Ultralytics image_size is one integer, so the network input is %s",
                self.slice_width,
                self.slice_height,
                image_size,
            )
        detection_model = AutoDetectionModel.from_pretrained(
            model_type="ultralytics",
            model_path=resolved,
            model=yolo,
            confidence_threshold=self.confidence_threshold,
            device=self.device,
            image_size=image_size,
        )
        self._yolo = yolo
        self._detection_model = detection_model
        self._resolved_weights = resolved
        logger.info(
            "loaded %s on %s slice=%sx%s overlap=%s conf=%s",
            resolved,
            self.device,
            self.slice_height,
            self.slice_width,
            self.overlap_ratio,
            self.confidence_threshold,
        )

    def detect(self, frame: np.ndarray) -> list[Detection]:
        import cv2

        require_bgr_frame(frame)
        self.load()
        from sahi.predict import get_sliced_prediction

        height, width = frame.shape[:2]
        if height < self.slice_height or width < self.slice_width:
            logger.info(
                "frame %sx%s is smaller than the %sx%s slice; SAHI clamps the windows to the frame",
                width,
                height,
                self.slice_width,
                self.slice_height,
            )
        # SAHI's Ultralytics wrapper treats the array as RGB and swaps to BGR
        # itself. OpenCV frames are already BGR, so swap once here.
        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        try:
            # slice_dir and slice_export_prefix stay None: slices must not be written.
            result = get_sliced_prediction(
                rgb,
                self._detection_model,
                slice_height=self.slice_height,
                slice_width=self.slice_width,
                overlap_height_ratio=self.overlap_ratio,
                overlap_width_ratio=self.overlap_ratio,
                perform_standard_pred=True,
                postprocess_type="GREEDYNMM",
                postprocess_match_metric="IOS",
                postprocess_match_threshold=0.5,
                postprocess_class_agnostic=False,
                verbose=0,
                auto_slice_resolution=False,
                slice_export_prefix=None,
                slice_dir=None,
                progress_bar=False,
                batch_size=self.batch_size,
                confidence_threshold=self.confidence_threshold,
            )
            return person_detections(result, confidence_threshold=self.confidence_threshold)
        finally:
            del rgb


def person_detections(result: object, *, confidence_threshold: float) -> list[Detection]:
    """Keep COCO person (class 0) boxes at or above `confidence_threshold`."""

    predictions = getattr(result, "object_prediction_list", result)
    if predictions is None:
        return []
    kept: list[Detection] = []
    for prediction in predictions:
        class_id = _category_id(prediction)
        if class_id != PERSON_CLASS_ID:
            continue
        score = _score(prediction)
        if score < confidence_threshold or score > 1:
            continue
        try:
            x1, y1, x2, y2 = _xyxy(prediction)
            kept.append(
                Detection(
                    x1=x1,
                    y1=y1,
                    x2=x2,
                    y2=y2,
                    confidence=score,
                    class_id=PERSON_CLASS_ID,
                )
            )
        except (TypeError, ValueError):
            logger.warning("dropping an invalid person box")
    return kept


def _category_id(prediction: object) -> int | None:
    category = getattr(prediction, "category", None)
    raw = getattr(category, "id", None)
    if isinstance(raw, bool) or raw is None:
        return None
    try:
        return int(raw)
    except (TypeError, ValueError):
        return None


def _score(prediction: object) -> float:
    score = getattr(prediction, "score", None)
    value = getattr(score, "value", score)
    try:
        number = float(value)
    except (TypeError, ValueError):
        return -1.0
    if not math.isfinite(number):
        return -1.0
    return number


def _xyxy(prediction: object) -> tuple[float, float, float, float]:
    bbox = prediction.bbox
    if hasattr(bbox, "minx"):
        coords = (bbox.minx, bbox.miny, bbox.maxx, bbox.maxy)
    else:
        coords = tuple(bbox)
        if len(coords) != 4:
            raise ValueError("bbox must be xyxy")
    x1, y1, x2, y2 = (float(coords[0]), float(coords[1]), float(coords[2]), float(coords[3]))
    return (x1, y1, x2, y2)
