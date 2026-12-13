from __future__ import annotations

import asyncio
import json
import sys
import time
import types
from pathlib import Path

import cv2
import httpx
import numpy as np
import pytest

from slownib_vision.cli import main
from slownib_vision.detector import (
    PERSON_CLASS_ID,
    Detection,
    MockDetector,
    Yolo11xSahiDetector,
    person_detections,
    require_bgr_frame,
    resolve_weights,
)
from slownib_vision.ingest_client import IngestResult
from slownib_vision.privacy import count_queue
from slownib_vision.scheduler import SnapshotCaptureError, capture_snapshot, grab_rtsp_frame, run_snapshot_loop
from tests.helpers import EXAMPLE_CONFIG, sample_camera

SERVICE_ROOT = Path(__file__).resolve().parents[1]


class _Category:
    def __init__(self, id_: int, name: str) -> None:
        self.id = id_
        self.name = name


class _Score:
    def __init__(self, value: float) -> None:
        self.value = value


class _BBox:
    def __init__(self, x1: float, y1: float, x2: float, y2: float) -> None:
        self.minx, self.miny, self.maxx, self.maxy = x1, y1, x2, y2


class _Pred:
    def __init__(self, class_id: int, name: str, score: float, box: tuple[float, float, float, float]) -> None:
        self.category = _Category(class_id, name)
        self.score = _Score(score)
        self.bbox = _BBox(*box)


class _Result:
    def __init__(self, predictions: list[_Pred]) -> None:
        self.object_prediction_list = predictions


def test_person_parser_keeps_class_zero_above_threshold() -> None:
    result = _Result(
        [
            _Pred(0, "person", 0.9, (10, 10, 30, 50)),
            _Pred(0, "person", 0.2, (40, 40, 60, 80)),
            _Pred(2, "car", 0.99, (1, 1, 20, 20)),
            _Pred(5, "person", 0.95, (5, 5, 15, 25)),
            _Pred(0, "person", 0.8, (0, 0, 0, 10)),
        ]
    )
    kept = person_detections(result, confidence_threshold=0.25)
    assert len(kept) == 1
    assert kept[0].class_id == PERSON_CLASS_ID
    assert kept[0].confidence == pytest.approx(0.9)
    assert (kept[0].x1, kept[0].y1, kept[0].x2, kept[0].y2) == (10, 10, 30, 50)


def test_resolve_weights_does_not_fetch(tmp_path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.chdir(tmp_path)
    assert resolve_weights("yolo11x.pt") == "yolo11x.pt"
    weight = tmp_path / "local.pt"
    weight.write_bytes(b"not-a-checkpoint")
    assert resolve_weights(str(weight)) == str(weight.resolve())
    with pytest.raises(FileNotFoundError):
        resolve_weights(str(tmp_path / "missing" / "yolo11x.pt"))
    detector = Yolo11xSahiDetector(model_path=str(tmp_path / "missing" / "yolo11x.pt"))
    with pytest.raises(FileNotFoundError):
        detector.load()


def test_detector_calls_yolo11x_and_sahi(monkeypatch: pytest.MonkeyPatch, tmp_path) -> None:
    monkeypatch.chdir(tmp_path)
    constructed: list[str] = []
    pretrained: dict[str, object] = {}
    sliced: dict[str, object] = {}

    class FakeYOLO:
        def __init__(self, path: str) -> None:
            constructed.append(path)
            self.path = path
            self.names = {0: "person", 2: "car"}
            self.moved = None

        def to(self, device: str) -> FakeYOLO:
            self.moved = device
            return self

    class FakeAuto:
        @staticmethod
        def from_pretrained(**kwargs: object) -> FakeAuto:
            pretrained.update(kwargs)
            model = FakeAuto()
            model.model = kwargs.get("model")
            return model

    def fake_sliced(image: np.ndarray, model: FakeAuto, **kwargs: object) -> _Result:
        sliced["pixel"] = tuple(int(channel) for channel in image[0, 0])
        sliced["model"] = model
        sliced["kwargs"] = kwargs
        return _Result(
            [
                _Pred(0, "person", 0.88, (4, 4, 20, 40)),
                _Pred(2, "car", 0.99, (30, 30, 50, 50)),
            ]
        )

    ultra = types.ModuleType("ultralytics")
    ultra.YOLO = FakeYOLO
    sahi = types.ModuleType("sahi")
    sahi.AutoDetectionModel = FakeAuto
    predict = types.ModuleType("sahi.predict")
    predict.get_sliced_prediction = fake_sliced
    monkeypatch.setitem(sys.modules, "ultralytics", ultra)
    monkeypatch.setitem(sys.modules, "sahi", sahi)
    monkeypatch.setitem(sys.modules, "sahi.predict", predict)

    frame = np.zeros((32, 32, 3), dtype=np.uint8)
    frame[0, 0] = (10, 20, 30)  # BGR
    detector = Yolo11xSahiDetector()
    first = detector.detect(frame)
    second = detector.detect(frame)
    assert constructed == ["yolo11x.pt"]
    assert pretrained["model_type"] == "ultralytics"
    assert pretrained["model"] is detector._yolo
    assert pretrained["confidence_threshold"] == 0.25
    assert pretrained["image_size"] == 640
    assert sliced["pixel"] == (30, 20, 10)
    kwargs = sliced["kwargs"]
    assert kwargs["slice_height"] == 640
    assert kwargs["slice_width"] == 640
    assert kwargs["overlap_height_ratio"] == 0.25
    assert kwargs["overlap_width_ratio"] == 0.25
    assert kwargs["perform_standard_pred"] is True
    assert kwargs["slice_dir"] is None
    assert kwargs["slice_export_prefix"] is None
    assert kwargs["auto_slice_resolution"] is False
    assert kwargs["verbose"] == 0
    assert kwargs["confidence_threshold"] == 0.25
    assert first == second
    assert len(first) == 1
    assert first[0].class_id == 0
    assert detector.model_version == "yolo11x.pt+sahi/640x640/ov0.25/conf0.25"


def test_checkpoint_whose_class_zero_is_not_person_is_refused(monkeypatch: pytest.MonkeyPatch, tmp_path) -> None:
    monkeypatch.chdir(tmp_path)
    calls = {"sliced": 0}

    class FakeYOLO:
        def __init__(self, path: str) -> None:
            self.names = {0: "cat"}

        def to(self, _device: str) -> FakeYOLO:
            return self

    class FakeAuto:
        @staticmethod
        def from_pretrained(**_kwargs: object) -> FakeAuto:
            raise AssertionError("SAHI should not be constructed")

    def fake_sliced(*_args: object, **_kwargs: object) -> _Result:
        calls["sliced"] += 1
        return _Result([])

    ultra = types.ModuleType("ultralytics")
    ultra.YOLO = FakeYOLO
    sahi = types.ModuleType("sahi")
    sahi.AutoDetectionModel = FakeAuto
    predict = types.ModuleType("sahi.predict")
    predict.get_sliced_prediction = fake_sliced
    monkeypatch.setitem(sys.modules, "ultralytics", ultra)
    monkeypatch.setitem(sys.modules, "sahi", sahi)
    monkeypatch.setitem(sys.modules, "sahi.predict", predict)

    frame = np.zeros((8, 8, 3), dtype=np.uint8)
    with pytest.raises(RuntimeError, match="not COCO 'person'"):
        Yolo11xSahiDetector().detect(frame)
    assert calls["sliced"] == 0


def test_pipeline_counts_the_corridor_and_scrubs() -> None:
    frame = np.full((320, 240, 3), 3, dtype=np.uint8)
    boxes = [
        Detection(40, 80, 80, 180, 0.4, 0),
        Detection(40, 0, 80, 40, 0.7, 0),
    ]
    payload = count_queue(frame, sample_camera(), MockDetector(boxes))
    assert payload.head_count == 1
    assert payload.point_id == "food-pizzamafia"
    assert np.all(frame == 0)


def test_require_bgr_frame_rejects_gray() -> None:
    with pytest.raises(ValueError):
        require_bgr_frame(np.zeros((8, 8), dtype=np.uint8))


class _Clock:
    def __init__(self) -> None:
        self.t = 0.0
        self.slept: list[float] = []

    def monotonic(self) -> float:
        return self.t

    async def sleep(self, seconds: float) -> None:
        self.slept.append(seconds)
        self.t += seconds


class _RecordingIngest:
    def __init__(self) -> None:
        self.payloads = []

    async def post_metric(self, payload):
        self.payloads.append(payload)
        return IngestResult(ok=True, attempts=1, status_code=200)


def test_loop_waits_out_the_remainder_of_the_interval() -> None:
    clock = _Clock()
    ingest = _RecordingIngest()

    async def capture(_url: str) -> np.ndarray:
        return np.zeros((16, 16, 3), dtype=np.uint8)

    asyncio.run(
        run_snapshot_loop(
            [sample_camera()],
            detector=MockDetector(),
            ingest=ingest,  # type: ignore[arg-type]
            interval_sec=20,
            capture=capture,
            sleep=clock.sleep,
            clock=clock.monotonic,
            max_ticks=2,
        )
    )
    assert len(ingest.payloads) == 2
    assert clock.slept == [20.0]


def test_interval_outside_15_to_30_is_rejected() -> None:
    async def capture(_url: str) -> np.ndarray:
        raise AssertionError("should not capture")

    with pytest.raises(ValueError, match="15 and 30"):
        asyncio.run(
            run_snapshot_loop(
                [sample_camera()],
                detector=MockDetector(),
                ingest=_RecordingIngest(),  # type: ignore[arg-type]
                interval_sec=1,
                capture=capture,
                max_ticks=1,
            )
        )


def test_captures_overlap_and_inference_does_not() -> None:
    release = asyncio.Event()
    started: list[str] = []

    async def capture(url: str) -> np.ndarray:
        started.append(url)
        if len(started) == 1:
            await asyncio.wait_for(release.wait(), timeout=1)
        else:
            release.set()
        return np.zeros((16, 16, 3), dtype=np.uint8)

    class Probe(MockDetector):
        def __init__(self) -> None:
            super().__init__(boxes=[])
            self.spans: list[tuple[float, float]] = []

        def detect(self, frame: np.ndarray) -> list[Detection]:
            super().detect(frame)
            begin = time.perf_counter()
            time.sleep(0.05)
            self.spans.append((begin, time.perf_counter()))
            return []

    probe = Probe()
    cameras = [
        sample_camera(camera_id="cam-a", rtsp_or_snapshot_url="http://192.0.2.21/a.jpg"),
        sample_camera(camera_id="cam-b", rtsp_or_snapshot_url="http://192.0.2.22/b.jpg"),
    ]
    asyncio.run(
        run_snapshot_loop(
            cameras,
            detector=probe,
            ingest=_RecordingIngest(),  # type: ignore[arg-type]
            interval_sec=15,
            capture=capture,
            max_ticks=1,
        )
    )
    assert len(started) == 2
    assert len(probe.spans) == 2
    ordered = sorted(probe.spans)
    assert ordered[0][1] <= ordered[1][0]


def test_one_camera_failing_does_not_stop_the_round() -> None:
    seen: list[str] = []

    async def capture(url: str) -> np.ndarray:
        seen.append(url)
        if url.endswith("/bad.jpg"):
            raise RuntimeError("camera offline")
        return np.zeros((16, 16, 3), dtype=np.uint8)

    ingest = _RecordingIngest()
    clock = _Clock()
    cameras = [
        sample_camera(camera_id="cam-ok", rtsp_or_snapshot_url="http://192.0.2.31/ok.jpg"),
        sample_camera(camera_id="cam-bad", rtsp_or_snapshot_url="http://192.0.2.32/bad.jpg"),
    ]
    asyncio.run(
        run_snapshot_loop(
            cameras,
            detector=MockDetector([Detection(40, 80, 80, 180, 0.6, 0)]),
            ingest=ingest,  # type: ignore[arg-type]
            interval_sec=15,
            capture=capture,
            sleep=clock.sleep,
            clock=clock.monotonic,
            max_ticks=2,
        )
    )
    assert seen.count("http://192.0.2.31/ok.jpg") == 2
    assert seen.count("http://192.0.2.32/bad.jpg") == 2
    assert len(ingest.payloads) == 2
    assert all(payload.camera_id == "cam-ok" for payload in ingest.payloads)
    assert all(payload.head_count == 1 for payload in ingest.payloads)


def test_http_snapshot_decodes_one_jpeg_and_rejects_the_rest() -> None:
    image = np.zeros((24, 24, 3), dtype=np.uint8)
    image[2:8, 2:8] = (0, 255, 0)
    ok, encoded = cv2.imencode(".jpg", image)
    assert ok
    jpeg = encoded.tobytes()

    def ok_handler(request: httpx.Request) -> httpx.Response:
        assert request.method == "GET"
        return httpx.Response(200, content=jpeg, headers={"content-type": "image/jpeg"})

    frame = asyncio.run(
        capture_snapshot(
            "http://192.0.2.11/snapshot.jpg",
            client=httpx.AsyncClient(transport=httpx.MockTransport(ok_handler)),
        )
    )
    assert frame.shape == (24, 24, 3)
    assert frame.flags.writeable
    assert frame.dtype == np.uint8

    def html_handler(_request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, content=jpeg, headers={"content-type": "text/html"})

    with pytest.raises(SnapshotCaptureError, match="content-type"):
        asyncio.run(
            capture_snapshot(
                "http://192.0.2.11/snapshot.jpg",
                client=httpx.AsyncClient(transport=httpx.MockTransport(html_handler)),
            )
        )

    def redirect_handler(_request: httpx.Request) -> httpx.Response:
        return httpx.Response(302, headers={"location": "http://192.0.2.99/other.jpg"})

    with pytest.raises(SnapshotCaptureError, match="HTTP 302"):
        asyncio.run(
            capture_snapshot(
                "http://192.0.2.11/snapshot.jpg",
                client=httpx.AsyncClient(transport=httpx.MockTransport(redirect_handler)),
            )
        )

    with pytest.raises(SnapshotCaptureError, match="exceeds 16 bytes"):
        asyncio.run(
            capture_snapshot(
                "http://192.0.2.11/snapshot.jpg",
                client=httpx.AsyncClient(transport=httpx.MockTransport(ok_handler)),
                max_bytes=16,
            )
        )


def test_rtsp_reads_one_frame_and_always_releases(monkeypatch: pytest.MonkeyPatch) -> None:
    state = {"reads": 0, "released": 0}

    class FakeCap:
        def __init__(self) -> None:
            self.opened = True

        def set(self, *_args: object) -> bool:
            return True

        def isOpened(self) -> bool:
            return self.opened

        def read(self):
            state["reads"] += 1
            return True, np.zeros((6, 6, 3), dtype=np.uint8)

        def release(self) -> None:
            state["released"] += 1

    monkeypatch.setattr(cv2, "VideoCapture", lambda *_args, **_kwargs: FakeCap())
    frame = grab_rtsp_frame("rtsp://192.0.2.13/bar")
    assert frame.shape == (6, 6, 3)
    assert state["reads"] == 1
    assert state["released"] == 1

    class Closed(FakeCap):
        def __init__(self) -> None:
            self.opened = False

        def read(self):
            raise AssertionError("a closed stream must not be read")

    monkeypatch.setattr(cv2, "VideoCapture", lambda *_args, **_kwargs: Closed())
    with pytest.raises(SnapshotCaptureError, match="did not open"):
        grab_rtsp_frame("rtsp://192.0.2.13/bar")
    assert state["released"] == 2


def test_analyze_image_and_benchmark_cli(tmp_path, capsys: pytest.CaptureFixture[str]) -> None:
    image_path = tmp_path / "frame.jpg"
    canvas = np.zeros((90, 90, 3), dtype=np.uint8)
    assert cv2.imwrite(str(image_path), canvas)
    roi = {
        "camera_id": "cam-food-pizzamafia",
        "point_id": "food-pizzamafia",
        "rtsp_or_snapshot_url": "http://192.0.2.11/snapshot.jpg",
        "polygon_points": [[0, 0], [80, 0], [80, 80], [0, 80]],
        "perspective_scale": 0.02,
    }
    roi_path = tmp_path / "one.json"
    roi_path.write_text(json.dumps(roi), encoding="utf-8")
    code = main(
        [
            "analyze-image",
            "--image",
            str(image_path),
            "--roi",
            str(roi_path),
            "--mock",
        ]
    )
    assert code == 0
    payload = json.loads(capsys.readouterr().out)
    assert payload["head_count"] == 0
    assert payload["camera_id"] == "cam-food-pizzamafia"
    assert set(payload) == {
        "camera_id",
        "point_id",
        "timestamp",
        "head_count",
        "density_score",
        "confidence",
        "inference_ms",
        "model_version",
    }

    code = main(["benchmark", "--synthetic", "--runs", "2", "--mock"])
    report = json.loads(capsys.readouterr().out)
    assert report["weights"] is None
    assert report["model_version"] == "mock"
    assert report["load_ms"] is None
    assert report["slice_height"] == 640
    assert report["overlap_ratio"] == 0.25
    assert report["confidence_threshold"] == 0.25
    assert len(report["runs"]) == 2
    assert report["runs"][0]["head_count"] == 0
    assert report["runs"][0]["density_score"] is None
    assert "accuracy" not in report
    assert "mae" not in report

    code = main(["benchmark", "--mock", "--runs", "1"])
    assert code == 2
    code = main(["run", "--mock", "--interval", "1", "--config", str(EXAMPLE_CONFIG)])
    assert code == 2


def test_run_cli_uses_the_example_cameras(monkeypatch: pytest.MonkeyPatch) -> None:
    captured: dict[str, object] = {}

    async def fake_loop(cameras, **kwargs):
        captured["ids"] = [camera.camera_id for camera in cameras]
        captured["interval"] = kwargs["interval_sec"]
        captured["detector"] = type(kwargs["detector"]).__name__

    monkeypatch.setattr("slownib_vision.cli.run_snapshot_loop", fake_loop)
    code = main(["run", "--mock", "--config", str(EXAMPLE_CONFIG)])
    assert code == 0
    assert captured["ids"] == [
        "cam-food-pizzamafia",
        "cam-food-lamici",
        "cam-bar-arena",
        "cam-gate-sud",
        "cam-gate-nord",
    ]
    assert captured["interval"] == 20
    assert captured["detector"] == "MockDetector"


def test_call_site_passes_null_slice_directory() -> None:
    source = (SERVICE_ROOT / "src" / "slownib_vision" / "detector.py").read_text(encoding="utf-8")
    assert "slice_dir=None" in source
    assert "slice_export_prefix=None" in source
    assert "YOLO(" in source
    assert "AutoDetectionModel.from_pretrained" in source
    assert "get_sliced_prediction" in source
