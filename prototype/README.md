# Dashboard Organizator NIBIRU

Prototipul de hackathon pentru operațiunile de coadă: standuri live, promoții și contractul camerelor, în același ecran.

```bash
cd prototype
npm install
npm run dev
```

Build: `npm run build`.

Numerele de comenzi și de venit sunt **Date demo simulate**. Cozile Trenta Pizza (stânga și dreapta) pornesc din benchmark-ul YOLO11x tiled+ROI de la Hackstage. `Resetează` readuce datele de bază.

Pe fiecare cadru real: **Original** / **YOLO + ROI**.

## Contract camere

Panoul **Conectare POC Camere** afișează și acceptă payload-ul stabil, ca obiect sau listă:

`stand_id`, `stand_name`, `camera_id`, `camera_angle`, `queue_count`, `raw_detector_count`, `calibration_factor`, `lambda_per_min`, `wait_minutes`, `status` (`green` | `yellow` | `red`), `confidence_note`, `detector`, `updated_at` (ISO-8601).

Exemplu local: `public/sample-telemetry.json`, inclusiv `trenta-pizza-hackstage-left` (raw 27 → 70, ×2,6, 35 min, red) și `trenta-pizza-hackstage-right` (raw 17 → 49, ×2,9, 24,5 min, red).
