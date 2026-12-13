# SlowNib vision engine

Python 3.11 service that turns a festival camera into a queue count.

Each round it grabs **one frame** from each configured camera, runs **YOLO11x** (`yolo11x.pt`) through **SAHI** sliced inference, keeps COCO class **0** (`person`), and counts only the boxes whose standing point lies inside that camera's queue polygon. It then overwrites the frame buffer and `POST`s a `SnapshotMetricPayload` — eight numeric/text fields, no pixels — to `POST /api/v1/snapshots/ingest`.

The default gap between rounds is **20 seconds**. The setting is rejected outside **15–30 seconds**.

This package does not estimate wait time. Wait time needs the service rate from the POS or the scanners, which lives with the API. The number this process is responsible for is `head_count`.

## Pipeline

```
camera  --one frame-->  RAM
                         |
                         v
              YOLO11x  (ultralytics.YOLO)
                         |
                         v
              SAHI sliced windows + one full-frame pass
                         |
                         v
              keep class 0, merge overlaps
                         |
                         v
              point-in-polygon on the queue corridor
                         |
                         v
              density = head_count / area_m²
                         |
                         v
              overwrite the frame with zeros
                         |
                         v
              POST JSON metric
```

Cameras in a round are fetched together. Inference on the shared YOLO11x instance runs one camera at a time. Two overlapping forward passes on one GPU is how an edge box runs out of memory.

## Models

`Yolo11xSahiDetector` does three library calls, and they are the production path:

1. `ultralytics.YOLO` on the checkpoint (`YOLO_MODEL_PATH`, default `yolo11x.pt`).
2. `sahi.AutoDetectionModel.from_pretrained(model_type="ultralytics", model=yolo, ...)`. The already-built YOLO instance is passed in, so the checkpoint is not loaded twice.
3. `sahi.predict.get_sliced_prediction` with `slice_height=640`, `slice_width=640`, `overlap_*=0.25`, `perform_standard_pred=True`, `postprocess_type="GREEDYNMM"`, `postprocess_match_metric="IOS"`, `confidence_threshold=0.25`.

Class 0 is filtered after the merge. SAHI's Ultralytics adapter does not take a class list. On load, if the checkpoint reports a class-0 name and that name is not `person`, the process refuses to start.

Why slicing: a full-frame pass resizes a wide CCTV shot down to the network input. People at the far end of a queue become a few pixels, and a box detector misses them. SAHI scores 640×640 windows at their own scale, overlaps them by 25% so a person on a cut is still inside some window, and keeps one full-frame pass so a person larger than a window is not lost. GREEDYNMM with intersection-over-smaller is SAHI's merge for those overlapping windows.

`slice_dir` and `slice_export_prefix` are passed as `None`. Slices are not written.

Sliced YOLO still looks for separate people. A frame where bodies merge into a texture — very dense, far from the lens, heavy rain at night — is outside what a box detector can separate. This package does not add a density-map counter for that case.

`head_count` is the number of person boxes whose reference point is inside the polygon. It is not multiplied by a calibration coefficient. `benchmark` prints the durations and counts it measured on the machine you run it on. It has no ground-truth set, and it does not print an accuracy figure.

Weights are not in the git repo (`*.pt` is ignored at the repo root). `resolve_weights` returns a bare name such as `yolo11x.pt` unchanged, which is the id Ultralytics loads from the working directory or its cache, and it returns an absolute path when the file is already there. A path with a directory that is not a file is an error. This process does not implement its own downloader.

`MockDetector` returns scripted boxes and ignores pixels. `--mock` and the unit tests use it.

## Snapshots, not a video decode

The organizer view wants a fresh count on the order of tens of seconds. A continuous decode would spend the camera VLAN and the edge device on frames nobody stores and nobody displays.

At a 20 second interval the service takes one frame in the time a 30 fps stream would take 600. The interval clamp exists so a bad deploy cannot turn this process into that stream.

RTSP handling is `VideoCapture`, one `read`, then `release`. HTTP handling is one `GET`, decoded with `cv2.imdecode`, capped at 20 MiB, with redirects refused and non-image content types refused. The response bytes are not written to disk.

## Queue corridor and density

`polygon_points` are pixels on the snapshot the camera returns: origin top-left, x right, y down. They are drawn once, when the camera is mounted.

The reference point is the horizontal centre of the box and 70% of the way from the top of the box to the bottom (`REFERENCE_Y_FRACTION`). On a standing person that lands nearer the feet than the head, which is the part that is inside the corridor. A box that only overlaps the polygon does not count, so passersby outside the rope stay out of `head_count`. Boundary points count (`cv2.pointPolygonTest` ≥ 0).

`perspective_scale` is **meters per pixel** on the ground plane, measured from a known distance in the frame. Density is people per square meter:

```
area_m2 = polygon_area_px * perspective_scale²
density_score = head_count / area_m2
```

`confidence` is the mean score of the boxes that were counted, or `0` when the corridor is empty. `inference_ms` is the time to detect and apply the corridor, not the time to fetch or POST.

## Privacy

What the code does:

- The frame is a numpy array. `count_queue` overwrites it with zeros before returning, including when inference raises. `del` only unbinds a name; the fill is what clears pixels another reference can still see.
- SAHI is called with `slice_dir=None`. The package does not call `imwrite`, `imencode`, or `VideoWriter`.
- If `face_recognition`, `insightface`, `deepface`, `facenet`, `facenet_pytorch`, or `mediapipe` is imported in this process, `count_queue` raises `PrivacyViolation`.
- `SnapshotMetricPayload` is a closed Pydantic model. An extra field, a bytes value, a string where a count belongs, or a naive timestamp is a validation error.
- String fields are length-capped so a frame cannot be stuffed into `model_version`.
- The dead-letter file is JSON lines of the same metric. A media suffix on that path is refused.
- `analyze-image` reads a file the operator named. It scrubs the decoded buffer. It does not delete the operator's file and it does not write a new image.

Slice copies allocated inside SAHI are not kept after `detect` returns. They are left to garbage collection. This code does not claim the allocator hands those pages back to the OS on the same line.

## Ingest

`API_INGEST_URL` is the full POST URL. Default: `http://127.0.0.1:8000/api/v1/snapshots/ingest`.

```json
{
  "camera_id": "cam-food-pizzamafia",
  "point_id": "food-pizzamafia",
  "timestamp": "2026-12-13T18:00:00Z",
  "head_count": 12,
  "density_score": 0.18,
  "confidence": 0.64,
  "inference_ms": 840.2,
  "model_version": "yolo11x.pt+sahi/640x640/ov0.25/conf0.25"
}
```

Timestamps are normalised to UTC and written as ISO-8601 with a `Z` suffix. The request carries `Idempotency-Key: {camera_id}:{timestamp}` so a retry is the same metric. Transport errors and HTTP 408, 409, 425, 429, and 5xx are retried with exponential backoff (`0.5s`, `1s`, `2s`, …, capped at 8s). A numeric `Retry-After` replaces that delay and is still capped. Any other status is written to the dead letter immediately. The response body is not stored.

`model_version` for the production detector encodes the checkpoint file name and the slice settings, so a metric can be tied back to the configuration that produced it.

## Configuration

Environment variables override the defaults. Names are the field names in upper case.

| Variable | Default | Meaning |
| --- | --- | --- |
| `CAMERA_CONFIG_PATH` | `config/cameras.nibiru.example.json` | Camera file. A relative path is also resolved next to this service. |
| `API_INGEST_URL` | `http://127.0.0.1:8000/api/v1/snapshots/ingest` | Full POST URL. |
| `SNAPSHOT_INTERVAL_SEC` | `20` | Must be between 15 and 30. |
| `YOLO_MODEL_PATH` | `yolo11x.pt` | Checkpoint file or bare Ultralytics name. |
| `SAHI_SLICE_HEIGHT` | `640` | Window height in pixels. |
| `SAHI_SLICE_WIDTH` | `640` | Window width in pixels. |
| `SAHI_OVERLAP_RATIO` | `0.25` | Overlap on both axes, in `[0, 1)`. |
| `CONFIDENCE_THRESHOLD` | `0.25` | Minimum person score. |
| `VISION_DEVICE` | `cpu` | Passed to Ultralytics and SAHI (`cpu`, `cuda:0`, …). |
| `SAHI_BATCH_SIZE` | `1` | Slices per forward batch. |
| `INGEST_MAX_RETRIES` | `5` | Attempts per metric, including the first. |
| `INGEST_BACKOFF_BASE_SEC` | `0.5` | First backoff. |
| `INGEST_BACKOFF_CAP_SEC` | `8` | Cap on backoff and on `Retry-After`. |
| `DEAD_LETTER_PATH` | unset | JSONL file. Unset means log only. |

`config/cameras.nibiru.example.json` lists five NIBIRU 2026 points: **Pizza Mafia · Music Spot**, **La Mici · Food Corner Nord**, **Bar NIBIRU Arena**, **Acces Sud**, **Acces Nord**. The polygons and the `0.02` meters-per-pixel value are placeholders on a 1280×720 frame, and the URLs are on the documentation network `192.0.2.0/24`. Replace both before pointing the process at a real camera.

## CLI

From `services/vision-engine`, with `PYTHONPATH=src` or after `pip install -e .`:

```bash
# Live loop. Replace the example URLs first.
slownib-vision run --config config/cameras.nibiru.example.json

# Same loop with no weights and a head_count of 0, to check wiring.
slownib-vision run --mock --config config/cameras.nibiru.example.json

# One local image. Prints the metric JSON to stdout. Does not POST.
slownib-vision analyze-image \
  --image frame.jpg \
  --roi config/cameras.nibiru.example.json \
  --camera-id cam-food-pizzamafia

# Time the detector. --mock skips weights. density_score is null without --roi,
# because people per square meter needs a corridor and a measured scale.
slownib-vision benchmark --synthetic --runs 3 --mock
slownib-vision benchmark --image frame.jpg --roi config/cameras.nibiru.example.json \
  --camera-id cam-gate-sud --runs 3
```

`--roi` may be the camera file, a single camera object, or a bare `[[x, y], ...]` polygon. A bare polygon also needs `--camera-id`, `--point-id`, and `--perspective-scale`.

`run` stops on SIGINT or SIGTERM after the current round, or sooner if it is waiting out the interval.

## Tests

The tests use synthetic frames, real OpenCV geometry, Pydantic validation, and `httpx.MockTransport`. They construct `MockDetector` or a fake SAHI result. They do not download `yolo11x.pt`.

```bash
cd services/vision-engine
python -m pip install pydantic 'pydantic-settings' numpy opencv-python-headless httpx pytest
python -m pytest
```

A full install, including Ultralytics and SAHI, is `pip install -r requirements.txt` and `pip install -e .`.

## Docker

```bash
docker build -t slownib-vision services/vision-engine
docker run --rm \
  -e API_INGEST_URL=http://api:8000/api/v1/snapshots/ingest \
  -e VISION_DEVICE=cpu \
  -v /path/to/yolo11x.pt:/models/yolo11x.pt:ro \
  -v /path/to/cameras.json:/app/config/cameras.json:ro \
  -e CAMERA_CONFIG_PATH=/app/config/cameras.json \
  slownib-vision run
```

The image runs as uid 10001. The weights file has to be readable by that user. The image build does not fetch a checkpoint.

## Layout

```
services/vision-engine/
  config/cameras.nibiru.example.json
  src/slownib_vision/
    config.py          settings and camera loader
    schemas.py         CameraROI, SnapshotMetricPayload
    detector.py        YOLO11x + SAHI, MockDetector
    roi.py             polygon test and density
    privacy.py         in-memory frame, telemetry check
    ingest_client.py   POST, retry, dead letter
    scheduler.py       15–30s multi-camera loop
    cli.py
  tests/
  Dockerfile
  pyproject.toml
  requirements.txt
```
