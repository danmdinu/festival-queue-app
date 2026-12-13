# Security

SlowNib is being published for HACKSTAGE.AI 2026 judging. This file is the rule for secrets and for what the camera pipeline is allowed to hold.

## Reporting

If you find an API key, token, password, or private key in this repository, report it through GitHub private vulnerability reporting on `danmdinu/festival-queue-app`. Do not open a public issue that repeats the secret.

## Secrets

Tracked files must not contain API keys, access tokens, database passwords, private keys, or filled `.env` files.

- Copy `.env.example` to `.env` for local runs. `.env` is gitignored. `.env.example` stays placeholders.
- `services/api` and `services/vision-engine` share `INGEST_TOKEN`. The vision engine sends it with snapshot telemetry. The API rejects ingest calls that do not present it. Generate a long random value locally. Do not commit it.
- `poc/camera-llm/estimate.py` is a research script, not the production path. It reads `XAI_API_KEY` or `OPENAI_API_KEY` from the process environment when someone re-runs the visual-LLM comparison. The production queue pipeline does not call that API and does not need those keys.
- YOLO weights (`*.pt`) are gitignored. Mount them into the vision engine. They are not part of the public tree.

Before this file was added, the tracked tree and the full git history were searched for cloud keys, GitHub tokens, Slack tokens, private keys, connection strings with embedded passwords, and hardcoded `API_KEY` / `SECRET` / `PASSWORD` / `TOKEN` literals. None were present. Demo images in the tree (61 files) carry no EXIF: no GPS, no camera serial, no owner field. That pass is a point in time. Later commits still follow the rules above.

## What the pipeline holds

Festival cameras contribute a snapshot every 15–30 seconds. `services/vision-engine` decodes that frame in RAM, counts people inside the queue region of interest, and drops the frame before the next one arrives. The frame is not written to disk, not stored in PostgreSQL, and not sent to `services/api`.

The API receives JSON telemetry: stand id, people in queue, service rate, timestamps. Cashless input is stand-level throughput from the organizer's single cashless system (transactions in a time window). The detector is a person counter inside a drawn region. It does not run face recognition and it does not receive names, tickets, wristband identifiers, or payment cards.

Photographs under `poc/camera-llm/`, `tech-poc/`, and `router/` are fixed jury fixtures for the counting demo. They are not a recording archive from a live festival deployment.
