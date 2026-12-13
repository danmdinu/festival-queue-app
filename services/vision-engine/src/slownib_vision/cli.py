"""Command line.

    slownib-vision run
    slownib-vision analyze-image --image FRAME --roi CAMERAS.json
    slownib-vision benchmark --synthetic --mock

`benchmark` prints measured durations and the count the detector emitted
on this machine. It does not print an accuracy figure: this package has
no ground-truth set to score against.
"""

from __future__ import annotations

import argparse
import asyncio
import json
import logging
import signal
import sys
import time
from pathlib import Path

import cv2
import numpy as np
from pydantic import ValidationError

from slownib_vision.config import VisionSettings, load_cameras
from slownib_vision.detector import BaseCrowdDetector, MockDetector, Yolo11xSahiDetector, require_bgr_frame
from slownib_vision.ingest_client import IngestClient
from slownib_vision.privacy import PrivacyViolation, count_queue, scrub_frame
from slownib_vision.roi import mean_confidence
from slownib_vision.scheduler import SnapshotCaptureError, run_snapshot_loop
from slownib_vision.schemas import CameraROI, telemetry_dict

logger = logging.getLogger("slownib_vision")


def configure_logging() -> None:
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s %(levelname)s %(name)s %(message)s",
        stream=sys.stderr,
    )
    # Request bodies are metrics, but debug logs from the HTTP stack are noisy
    # and easy to turn into a place where a future change dumps a frame.
    for name in ("httpx", "httpcore", "ultralytics", "sahi"):
        logging.getLogger(name).setLevel(logging.WARNING)


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="slownib-vision")
    sub = parser.add_subparsers(dest="command", required=True)

    run = sub.add_parser("run", help="capture snapshots and POST counts until SIGTERM")
    run.add_argument("--config", type=Path, default=None, help="camera ROI JSON")
    run.add_argument("--interval", type=float, default=None, help="seconds between rounds, 15 to 30")
    run.add_argument("--mock", action="store_true", help="MockDetector, no weights")

    analyze = sub.add_parser("analyze-image", help="count one local image and print the metric JSON")
    analyze.add_argument("--image", type=Path, required=True)
    analyze.add_argument("--roi", type=Path, required=True, help="camera config JSON, one camera object, or a bare polygon")
    analyze.add_argument("--camera-id", default=None)
    analyze.add_argument("--point-id", default=None)
    analyze.add_argument("--perspective-scale", type=float, default=None, help="meters per pixel; required for a bare polygon")
    analyze.add_argument("--mock", action="store_true")

    bench = sub.add_parser("benchmark", help="time the detector on a synthetic frame or a local image")
    bench.add_argument("--image", type=Path, default=None)
    bench.add_argument("--synthetic", action="store_true", help="1280x720 black frame")
    bench.add_argument("--roi", type=Path, default=None)
    bench.add_argument("--camera-id", default=None)
    bench.add_argument("--runs", type=int, default=3)
    bench.add_argument("--mock", action="store_true")
    return parser


def build_detector(settings: VisionSettings, *, mock: bool) -> BaseCrowdDetector:
    if mock:
        return MockDetector()
    return Yolo11xSahiDetector(
        model_path=settings.yolo_model_path,
        confidence_threshold=settings.confidence_threshold,
        slice_height=settings.sahi_slice_height,
        slice_width=settings.sahi_slice_width,
        overlap_ratio=settings.sahi_overlap_ratio,
        device=settings.vision_device,
        batch_size=settings.sahi_batch_size,
    )


def load_bgr(path: Path) -> np.ndarray:
    if not path.is_file():
        raise FileNotFoundError(path)
    frame = cv2.imread(str(path), cv2.IMREAD_COLOR)
    if frame is None:
        raise ValueError(f"could not decode {path} as an image")
    return require_bgr_frame(frame)


def camera_from_roi_args(
    path: Path,
    *,
    camera_id: str | None,
    point_id: str | None,
    perspective_scale: float | None,
) -> CameraROI:
    data = json.loads(path.read_text(encoding="utf-8"))
    if isinstance(data, dict) and "cameras" in data:
        cameras = load_cameras(path)
        if camera_id is None:
            if len(cameras) != 1:
                raise ValueError(f"{path} has {len(cameras)} cameras; pass --camera-id")
            return cameras[0]
        for camera in cameras:
            if camera.camera_id == camera_id:
                return camera
        raise ValueError(f"camera_id {camera_id!r} is not in {path}")
    if isinstance(data, dict) and "polygon_points" in data:
        return CameraROI.model_validate(data)
    if isinstance(data, list):
        if not camera_id or not point_id or perspective_scale is None:
            raise ValueError("a bare polygon needs --camera-id, --point-id, and --perspective-scale")
        return CameraROI(
            camera_id=camera_id,
            point_id=point_id,
            rtsp_or_snapshot_url="http://127.0.0.1/local-image",
            polygon_points=data,
            perspective_scale=perspective_scale,
        )
    raise ValueError(f"{path} is not a camera config, a camera object, or a polygon")


def _settings_from_args(args: argparse.Namespace) -> VisionSettings:
    overrides: dict[str, object] = {}
    if getattr(args, "config", None) is not None:
        overrides["camera_config_path"] = args.config
    if getattr(args, "interval", None) is not None:
        overrides["snapshot_interval_sec"] = args.interval
    return VisionSettings(**overrides)


async def _cmd_run(args: argparse.Namespace) -> int:
    settings = _settings_from_args(args)
    cameras = load_cameras(settings.camera_config_path)
    detector = build_detector(settings, mock=args.mock)
    stop = asyncio.Event()

    def _stop(signum: int, _frame: object) -> None:
        logger.info("received signal %s, finishing the current round", signum)
        stop.set()

    previous = {sig: signal.signal(sig, _stop) for sig in (signal.SIGINT, signal.SIGTERM)}
    try:
        async with IngestClient(
            settings.api_ingest_url,
            max_retries=settings.ingest_max_retries,
            backoff_base_sec=settings.ingest_backoff_base_sec,
            backoff_cap_sec=settings.ingest_backoff_cap_sec,
            dead_letter_path=settings.dead_letter_path,
        ) as ingest:
            await run_snapshot_loop(
                cameras,
                detector=detector,
                ingest=ingest,
                interval_sec=settings.snapshot_interval_sec,
                stop_event=stop,
            )
    finally:
        for sig, handler in previous.items():
            signal.signal(sig, handler)
    return 0


def _cmd_analyze(args: argparse.Namespace) -> int:
    settings = VisionSettings()
    camera = camera_from_roi_args(
        args.roi,
        camera_id=args.camera_id,
        point_id=args.point_id,
        perspective_scale=args.perspective_scale,
    )
    detector = build_detector(settings, mock=args.mock)
    frame = load_bgr(args.image)
    try:
        payload = count_queue(frame, camera, detector)
    finally:
        scrub_frame(frame)
        del frame
    json.dump(telemetry_dict(payload), sys.stdout, indent=2, allow_nan=False)
    sys.stdout.write("\n")
    return 0


def _cmd_benchmark(args: argparse.Namespace) -> int:
    if args.synthetic == bool(args.image):
        raise ValueError("pass exactly one of --synthetic or --image")
    if args.runs < 1 or args.runs > 50:
        raise ValueError("--runs must be between 1 and 50")
    settings = VisionSettings()
    detector = build_detector(settings, mock=args.mock)
    camera = None
    if args.roi is not None:
        camera = camera_from_roi_args(
            args.roi,
            camera_id=args.camera_id,
            point_id=None,
            perspective_scale=None,
        )

    load_ms: float | None = None
    load = getattr(detector, "load", None)
    if callable(load):
        started = time.perf_counter()
        load()
        load_ms = (time.perf_counter() - started) * 1000.0

    runs: list[dict[str, object]] = []
    for _ in range(args.runs):
        frame = np.zeros((720, 1280, 3), dtype=np.uint8) if args.synthetic else load_bgr(args.image)
        try:
            if camera is not None:
                payload = count_queue(frame, camera, detector)
                runs.append(
                    {
                        "inference_ms": payload.inference_ms,
                        "head_count": payload.head_count,
                        "density_score": payload.density_score,
                        "confidence": payload.confidence,
                    }
                )
            else:
                started = time.perf_counter()
                detections = detector.detect(frame)
                elapsed_ms = (time.perf_counter() - started) * 1000.0
                runs.append(
                    {
                        "inference_ms": elapsed_ms,
                        "head_count": len(detections),
                        "density_score": None,
                        "confidence": mean_confidence(detections),
                    }
                )
        finally:
            scrub_frame(frame)
            del frame

    report = {
        "model_version": detector.model_version,
        "weights": None if args.mock else settings.yolo_model_path,
        "device": settings.vision_device,
        "slice_height": settings.sahi_slice_height,
        "slice_width": settings.sahi_slice_width,
        "overlap_ratio": settings.sahi_overlap_ratio,
        "confidence_threshold": settings.confidence_threshold,
        "load_ms": load_ms,
        "runs": runs,
        "inference_ms_mean": sum(float(row["inference_ms"]) for row in runs) / len(runs),
    }
    json.dump(report, sys.stdout, indent=2, allow_nan=False)
    sys.stdout.write("\n")
    return 0


def main(argv: list[str] | None = None) -> int:
    configure_logging()
    parser = build_parser()
    args = parser.parse_args(argv)
    try:
        if args.command == "run":
            return asyncio.run(_cmd_run(args))
        if args.command == "analyze-image":
            return _cmd_analyze(args)
        if args.command == "benchmark":
            return _cmd_benchmark(args)
    except (ValidationError, ValueError, FileNotFoundError, SnapshotCaptureError, PrivacyViolation, OSError) as exc:
        print(f"slownib-vision: {exc}", file=sys.stderr)
        return 2
    print(f"slownib-vision: unknown command {args.command}", file=sys.stderr)
    return 2
