# SlowNib vision worker. Python 3.11.
# The image does not download YOLO weights. Mount yolo11x.pt at /models/yolo11x.pt
# (readable by uid 10001) or set YOLO_MODEL_PATH to a bare Ultralytics name
# such as yolo11x.pt if this container is allowed to use the Ultralytics cache.

FROM python:3.11-slim-bookworm

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    CAMERA_CONFIG_PATH=/app/config/cameras.nibiru.example.json \
    YOLO_MODEL_PATH=/models/yolo11x.pt \
    DEAD_LETTER_PATH=/app/var/dead-letter.jsonl

RUN apt-get update \
    && apt-get install -y --no-install-recommends libglib2.0-0 libgomp1 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY pyproject.toml requirements.txt README.md ./
COPY src ./src
COPY config ./config

RUN pip install --no-cache-dir -r requirements.txt \
    && pip install --no-cache-dir --no-deps .

RUN useradd --create-home --uid 10001 --shell /usr/sbin/nologin vision \
    && mkdir -p /models /app/var \
    && chown -R vision:vision /app /models

USER vision

ENTRYPOINT ["slownib-vision"]
CMD ["run"]
