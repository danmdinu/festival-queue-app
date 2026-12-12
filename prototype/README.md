# Prototip NIBIRU · cozi și venit

Demo de hackathon pentru pilotul B2B (anul 1) și harta de aglomerație din aplicația NIBIRU (anul 2). Totul e în browser, cu stare partajată în `localStorage`.

```bash
cd prototype
npm install
npm run dev
```

Build: `npm run build`.

Comutatorul de sus trece între **Anul 1 · Pilot intern** (ops) și **Anul 2 · Busyness Map** (participant). Un discount activat la un stand liber apare imediat ca ofertă în aplicație. `Resetează` readuce datele demo.

Numerele de coadă, comenzi și venit sunt **Date demo simulate**. Cele două poze din panoul de camere sunt capturi reale de la Hackstage (coadă pizza și holul de intrare).

## Contract camere

Panoul **Conectare POC Camere** afișează și acceptă payload-ul stabil al modulului de camere, ca obiect sau listă:

`stand_id`, `stand_name`, `camera_id`, `camera_angle`, `queue_count`, `raw_detector_count`, `calibration_factor`, `lambda_per_min`, `wait_minutes`, `status` (`green` | `yellow` | `red`), `confidence_note`, `detector`, `updated_at` (ISO-8601).

Potrivire după `stand_id`: `poarta-nord`, `poarta-plaja`, `nebula-grill`, `rock-tacos`, `beach-bar`, `main-stage-bar`, `garden-bar`, `cashless-plaza`.

Exemplu local: `public/sample-telemetry.json` (butonul „Exemplu demo” sau „Preia JSON”). Un endpoint extern se lipește în câmpul de endpoint; dacă CORS blochează fetch-ul, JSON-ul se poate lipi manual.
