# SlowNib

Real-time queue reduction and operations for large music festivals (10,000–100,000 attendees a day). The working model is **NIBIRU 2026 (Costinești)**: 60 points of entry, food, bar, and utilities, one organizer, one cashless system.

**HACKSTAGE.AI 2026 — Festival Experience.** Judges start at **[SlowNib Hub](https://slownib-hub.apps.grok.bot)**.

SlowNib is two applications and one technical demo.

| Surface | Who it is for | URL |
|---|---|---|
| **SlowNib Hub** | Judge entry point. Opens the two applications and the technical demo. | https://slownib-hub.apps.grok.bot |
| **Nibi · FestivalApp** | Attendees. Live map and **Nibi · Recomandări**. | https://nibi.apps.grok.bot |
| **Nibi · Organizer** | Festival operations, across the 60 NIBIRU points. | https://nibiru.apps.grok.bot |
| **SlowNib Tech POC** | Proof that a camera snapshot can produce a queue count. | https://slow-nib.apps.grok.bot |

**Context, pe scurt.** SlowNib este platforma de reducere a cozilor și de operare în timp real pentru festivaluri mari de muzică, construită pe modelul NIBIRU 2026 (Costinești), pista Festival Experience la HACKSTAGE.AI 2026. Produsul are două aplicații — Nibi · FestivalApp pentru participanți și Nibi · Organizer pentru echipa festivalului — și un demo tehnic, SlowNib Tech POC. Intrarea pentru juriu este SlowNib Hub.

## Executive summary

People buy a festival ticket for the music and the people they came with. On site they lose that time in lines: gates, food, bars, toilets, cashless top-up, merchandise, shuttle, cloakroom. Mobile signal is poor, rushes are sudden, batteries die, and nobody reads a long instruction.

SlowNib measures those lines from the cameras the festival already has, turns each line into a wait in minutes, and shows that number to the guest and to the organizer while the day is still in progress. The guest gets a map and a recommendation toward a stand that can actually serve them. The organizer sees the same imbalance as wait, revenue, and a concrete next action.

The organizer buys one system. Cashless stays the festival's own centralized system, shared across all 60 points.

## Walk the live demos

1. Open [SlowNib Hub](https://slownib-hub.apps.grok.bot).
2. Open [Nibi · FestivalApp](https://nibi.apps.grok.bot). The map is the NIBIRU 2026 map. Queues are live. **Nibi · Recomandări** points at a stand that is free.
3. Open [Nibi · Organizer](https://nibiru.apps.grok.bot). Alerts, wait by zone, food&beverage takings, and the ranking of long queues against open capacity.
4. Open [SlowNib Tech POC](https://slow-nib.apps.grok.bot). Same photograph in, specialized person detector (YOLO11x, sliced, region of interest) versus a general visual model. The app receives numbers, not the picture.

The organizer prototype labels its money figures as a simulated scenario. The decision logic is what to judge: where the line is, what it costs, what to do before the next rush.

## The problem and the business case

45% of people abandon a queue when the line gets too long `(Oracle study, US stadiums)`. When wait times drop, food&beverage spend can rise by up to 42% `(Oracle study, US stadiums)`.

We heard the same abandonment in our own interviews with festivalgoers, including 17 NIBIRU attendees. When the wait stretches, they leave the queue. They also miss artists they came to see, because the line ate the set.

That abandoned purchase is the revenue SlowNib is built to recover. An overloaded pizza stand loses the order. A stand two minutes away can take it. **Nibi · Recomandări** moves that demand while the set break is still on. The organizer sees the shift in **Nibi · Organizer**: which point is blocking takings right now, which nearby point can absorb the people, and what to staff before the headliner ends and the crowd hits the food court.

Both the vendor and the organizer get the sale that the long line was about to destroy. The guest gets the meal and the set.

### Centralized cashless, and a number that works on Day 1

A large festival runs one centralized cashless system, owned by the organizer. Wristband top-up and spend already land in that one system. SlowNib reads stand-level throughput from it, across all 60 points, from that single feed.

The wait estimate is available on Day 1, before any cashless event has arrived.

```
wait_minutes = people_in_queue ÷ measured_stand_service_rate
```

`people_in_queue` comes from the camera snapshot. `measured_stand_service_rate` is how many people that stand serves per minute, measured for the stand (bar, food, gate, and the rest). The formula is usable on the morning the gates open, before any cashless event has arrived.

When cashless transactions start landing, the formula stays the same and the rate gets sharper: observed transactions per minute for that stand replace the measured rate. The camera still supplies `people_in_queue`. Cashless supplies a better `measured_stand_service_rate`.

The notes in `poc/camera-llm/` used assumed rates per queue type, because those runs had no till. Production uses a measured per-stand rate, then cashless throughput.

## Technical architecture

```mermaid
flowchart LR
  cameras["Festival cameras<br/>15–30s snapshots"] --> vision["services/vision-engine<br/>Python: YOLO11x + SAHI + OpenCV ROI"]
  vision -->|"POST /api/v1/snapshots/ingest<br/>JSON telemetry only"| api["services/api<br/>Node.js / TypeScript<br/>Fastify/Express + Zod<br/>WebSocket / SSE"]
  cashless["Centralized cashless<br/>one organizer system"] -->|"POST /api/v1/cashless/events"| api
  api --> db["packages/db<br/>PostgreSQL"]
  api --> organizer["Nibi · Organizer"]
  api --> app["Nibi · FestivalApp<br/>map and Nibi · Recomandări"]
```

The vision engine draws a queue polygon once per camera, the way a camera is commissioned on site. YOLO11x runs on overlapping slices (SAHI) so people far from the lens still count, then OpenCV keeps only the boxes whose reference point falls inside that polygon. Passers-by outside the queue stay out of the number. The process posts JSON and discards the frame. `services/api` validates the body with Zod, stores the reading in PostgreSQL, recomputes wait, and pushes it to both applications over SSE, with WebSocket on the same service for the organizer dashboard.

### Why 15–30s snapshots instead of continuous video

A festival network is congested exactly when the lines are worst. SlowNib takes one snapshot every 15–30 seconds from the cameras already installed.

- Bandwidth stays small enough for that network. A snapshot on a timer is a different traffic shape from a live video stream per camera.
- Counting runs on the snapshot. There is no GPU farm ingesting video.
- The deployment stores no recordings. The artifact of a cycle is a count.

Fifteen to thirty seconds matches how slowly a queue's wait actually changes. The question the guest asks is "how many minutes from here."

### Privacy by architecture

The frame lives in RAM inside `services/vision-engine` for the length of one inference. It is then dropped. It is not written to disk, not written to the database, and not uploaded. The POST to `/api/v1/snapshots/ingest` is the count, the stand, the camera id, and the time.

The model detects people inside a region. It does not do face recognition. Names, tickets, wristband ids, and card data are not inputs. Cashless events are stand-level throughput from the organizer's own system: how many transactions closed in a window at that stand.

## Repository structure

Production platform:

| Path | Role |
|---|---|
| `services/api/` | HTTP API, validation, live fan-out, recommendations, alerts. Node.js, TypeScript, Zod, Fastify/Express, WebSocket/SSE. |
| `packages/db/` | PostgreSQL schema and access for queue readings, cashless throughput, and alerts. |
| `services/vision-engine/` | Snapshot in, person count inside the ROI, JSON out. Python, YOLO11x, SAHI, OpenCV. |
| `docker-compose.yml` | API, database, and vision engine for a local run. |
| `.env.example` | Placeholder configuration. No real secrets. |

Interactive HACKSTAGE.AI demos (these are the live URLs above):

| Path | Role |
|---|---|
| `router/` | SlowNib Hub. Static entry page, team, and the business case. |
| `client-prototype/` | Nibi · FestivalApp. Attendee map and Nibi · Recomandări. |
| `prototype/` | Nibi · Organizer. Operations dashboard over the 60-point NIBIRU catalog. |
| `tech-poc/` | SlowNib Tech POC. Camera counting on jury photographs. |

Research and stage notes sit beside the two applications and the technical demo:

| Path | Role |
|---|---|
| `poc/camera-llm/` | Earlier research: visual LLM versus YOLO on the same frames, with manual counts. |
| `docs/` | Stage notes and the decision log. |
| `backend/`, `mobile/` | Placeholders from the original stage plan. The production API is `services/api/`. |

The organizer catalog in `prototype/src/data/catalog.ts` is the 60 NIBIRU points: 15 food, 15 bar, 15 gates, 15 utilities (toilets, water, charging, cashless top-up, cloakroom, medical).

## Local quickstart

The judge URLs above are the running demos. A local production run from this repository:

```bash
cp .env.example .env
docker compose up --build
```

`docker compose up` starts PostgreSQL (`packages/db`), `services/api`, and `services/vision-engine`. YOLO weights are not in git (`*.pt` is ignored). Mount them into the vision-engine service.

### Environment

`.env.example` holds placeholders only. `.env` is gitignored. See `SECURITY.md`.

| Variable | Who reads it | Meaning |
|---|---|---|
| `DATABASE_URL` | `services/api`, `packages/db` | PostgreSQL URL. Local compose only. Change it before any shared deploy. |
| `API_PORT` | `services/api` | HTTP port. Default `3000`. |
| `INGEST_TOKEN` | `services/api`, `services/vision-engine` | Shared secret on `POST /api/v1/snapshots/ingest`. The API rejects a call without it. |

`poc/camera-llm/estimate.py` is outside compose. Re-running it requires `XAI_API_KEY` or `OPENAI_API_KEY` in the environment. The queue platform runs without either key.

### API reference

Base path `/api/v1`. Telemetry is JSON. No image bytes on any of these routes.

`GET /api/v1/queues/live` — Server-Sent Events. Current wait for each stand, for FestivalApp and Organizer.

```
event: queue
data: {"stand_id":"food-pizzamafia","people_in_queue":36,"measured_stand_service_rate":1.6,"wait_minutes":22.5,"rate_source":"measured"}
```

`rate_source` is `measured` on Day 1. It becomes `cashless` once observed transactions per minute replace the measured rate. `people_in_queue` still comes from the camera.

The Pizza Mafia figures above are the NIBIRU catalog baseline in `prototype/src/data/catalog.ts`: 36 people in queue, service rate 1.6 per minute, wait 22.5 minutes.

`GET /api/v1/recommendations` — Nibi · Recomandări. For a busy stand, another stand in the same zone with a shorter wait.

```json
{
  "from_stand_id": "food-pizzamafia",
  "to_stand_id": "food-music-2",
  "from_wait_minutes": 22.5,
  "to_wait_minutes": 6.0,
  "reason": "same zone, shorter wait"
}
```

`food-music-2` is Music Spot · Food, the same zone as Pizza Mafia. Catalog baseline: 12 people, rate 2 per minute, wait 6 minutes.

`POST /api/v1/snapshots/ingest` — vision engine to API. Header `Authorization: Bearer <INGEST_TOKEN>`. Body:

```json
{
  "camera_id": "cam-music-spot-01",
  "captured_at": "2026-08-01T18:42:15Z",
  "stand_id": "food-pizzamafia",
  "people_in_queue": 36,
  "measured_stand_service_rate": 1.6
}
```

`POST /api/v1/cashless/events` — stand-level throughput from the organizer's cashless system. This is how the service rate is refined after Day 1. The body is a transaction count over a window at that stand. The count below is an example window.

```json
{
  "stand_id": "food-pizzamafia",
  "occurred_at": "2026-08-01T18:42:40Z",
  "transactions": 4,
  "window_seconds": 60
}
```

`GET /api/v1/alerts` — points whose wait or people-per-open-post have crossed the threshold configured for that point, plus the organizer action attached to the alert (staff, open a window, redirect).

### Tests

```bash
npm test --prefix services/api
pytest services/vision-engine
```

### Interactive demos, locally

Node.js 20 or newer.

```bash
# SlowNib Hub — http://127.0.0.1:8787
cd router && npm install && npm start

# Nibi · FestivalApp
cd client-prototype && npm install && npm run dev

# Nibi · Organizer
cd prototype && npm install && npm run dev

# SlowNib Tech POC
cd tech-poc && npm install && npm run dev
```

`router` binds to `127.0.0.1` and reads `PORT` (default `8787`). Each Vite dev server prints its own URL.

The visual-LLM comparison is a separate research script. The live demo path is the Tech POC.

```bash
cd poc/camera-llm
export XAI_API_KEY=...          # or OPENAI_API_KEY with --provider openai
python3 estimate.py images/[a-f]_*.jpg --out llm_readings.json
```

## Team

Two technical profiles, and four Romanian Business Leaders organizers with more than 150 events behind them. Philipe sits in both groups: he writes software and he organizes events.

| Name | Role |
|---|---|
| **Dan Mihai Dinu** | CTO at SOLO. Previously Skype, Microsoft, Bolt, and Grafana. [LinkedIn](https://www.linkedin.com/in/danmdinu) |
| **Philipe Soueidan** | Software developer, and RBL event organizer (project and community). [LinkedIn](https://www.linkedin.com/in/philipe-soueidan-564643272) |
| **Lavinia Ioana Antone** | RBL events director. Event operations and the product's operating reality. [LinkedIn](https://www.linkedin.com/in/lavinia-ioana-antone) |
| **Ioana Deneș** | RBL logistics manager and founder of FUN4EVER. Event operations and the product's operating reality. [LinkedIn](https://www.linkedin.com/in/ioanadenes) |
| **Teodora Gaftoi** | RBL events coordinator. Event operations and the product's operating reality. [LinkedIn](https://www.linkedin.com/in/teodora-gaftoi-239960236) |

## Security

Secrets, the ingest token, and what happens to a camera frame are in [SECURITY.md](SECURITY.md).
