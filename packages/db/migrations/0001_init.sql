-- SlowNib initial schema. Idempotent so compose and API boot can re-apply it.
-- Telemetry only: counts, rates, and organizer cashless batches. No frames, no guest PII.

DO $$ BEGIN
  CREATE TYPE point_category AS ENUM ('food', 'bar', 'entry', 'utilities');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE camera_status AS ENUM ('online', 'degraded', 'offline');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE estimation_source AS ENUM ('service_rate_day1', 'cashless_calibrated');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE alert_severity AS ENUM ('info', 'warning', 'critical');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE alert_status AS ENUM ('open', 'acknowledged', 'resolved');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE alert_kind AS ENUM ('wait_threshold', 'crowd_surge');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS festival_points (
  id text PRIMARY KEY,
  name text NOT NULL,
  category point_category NOT NULL,
  subcategory text NOT NULL,
  zone text NOT NULL,
  walk_zone text NOT NULL,
  latitude double precision NOT NULL,
  longitude double precision NOT NULL,
  service_rate_per_min double precision NOT NULL,
  open_lanes integer NOT NULL,
  max_lanes integer NOT NULL,
  staff_count integer NOT NULL,
  capacity_unit text NOT NULL,
  wait_warning_min double precision NOT NULL DEFAULT 12,
  wait_critical_min double precision NOT NULL DEFAULT 20,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT festival_points_rate_positive CHECK (service_rate_per_min > 0),
  CONSTRAINT festival_points_lat CHECK (latitude BETWEEN -90 AND 90),
  CONSTRAINT festival_points_lng CHECK (longitude BETWEEN -180 AND 180),
  CONSTRAINT festival_points_lanes CHECK (open_lanes >= 0 AND max_lanes >= open_lanes AND staff_count >= 0),
  CONSTRAINT festival_points_thresholds CHECK (
    wait_warning_min > 0 AND wait_critical_min > wait_warning_min
  )
);

CREATE INDEX IF NOT EXISTS festival_points_category_zone_idx
  ON festival_points (category, zone);

CREATE INDEX IF NOT EXISTS festival_points_walk_zone_idx
  ON festival_points (walk_zone);

CREATE TABLE IF NOT EXISTS camera_nodes (
  id uuid PRIMARY KEY,
  camera_id text NOT NULL UNIQUE,
  point_id text NOT NULL REFERENCES festival_points (id) ON DELETE CASCADE,
  snapshot_interval_sec integer NOT NULL,
  roi_polygon_json jsonb NOT NULL,
  status camera_status NOT NULL DEFAULT 'offline',
  last_seen_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT camera_interval CHECK (snapshot_interval_sec BETWEEN 15 AND 30)
);

CREATE INDEX IF NOT EXISTS camera_nodes_point_idx ON camera_nodes (point_id);

CREATE TABLE IF NOT EXISTS queue_snapshots (
  id uuid PRIMARY KEY,
  camera_id text NOT NULL REFERENCES camera_nodes (camera_id) ON DELETE RESTRICT,
  point_id text NOT NULL REFERENCES festival_points (id) ON DELETE CASCADE,
  captured_at timestamptz NOT NULL,
  head_count integer NOT NULL,
  density_score double precision NOT NULL,
  confidence double precision NOT NULL,
  estimated_wait_min double precision NOT NULL,
  estimation_source estimation_source NOT NULL,
  effective_service_rate_per_min double precision NOT NULL,
  ingested_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT snapshot_head_nonneg CHECK (head_count >= 0),
  CONSTRAINT snapshot_density CHECK (density_score >= 0 AND density_score <= 1),
  CONSTRAINT snapshot_confidence CHECK (confidence >= 0 AND confidence <= 1),
  CONSTRAINT snapshot_wait_nonneg CHECK (estimated_wait_min >= 0),
  CONSTRAINT snapshot_rate_positive CHECK (effective_service_rate_per_min > 0)
);

CREATE INDEX IF NOT EXISTS queue_snapshots_point_captured_idx
  ON queue_snapshots (point_id, captured_at DESC, ingested_at DESC);

CREATE INDEX IF NOT EXISTS queue_snapshots_camera_captured_idx
  ON queue_snapshots (camera_id, captured_at DESC);

CREATE TABLE IF NOT EXISTS cashless_transaction_batches (
  id uuid PRIMARY KEY,
  source_system text NOT NULL DEFAULT 'nibiru-organizer-cashless',
  point_id text NOT NULL REFERENCES festival_points (id) ON DELETE CASCADE,
  window_start timestamptz NOT NULL,
  window_end timestamptz NOT NULL,
  transaction_count integer NOT NULL,
  served_count integer NOT NULL,
  gross_amount_ron numeric(12, 2),
  derived_service_rate_per_min double precision NOT NULL,
  external_batch_id text UNIQUE,
  received_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT cashless_organizer_only CHECK (source_system = 'nibiru-organizer-cashless'),
  CONSTRAINT cashless_window CHECK (window_end > window_start),
  CONSTRAINT cashless_counts CHECK (
    transaction_count >= 0
    AND served_count >= 0
    AND served_count <= transaction_count
  ),
  CONSTRAINT cashless_rate_nonneg CHECK (derived_service_rate_per_min >= 0),
  CONSTRAINT cashless_amount_nonneg CHECK (gross_amount_ron IS NULL OR gross_amount_ron >= 0)
);

CREATE INDEX IF NOT EXISTS cashless_point_window_idx
  ON cashless_transaction_batches (point_id, window_end DESC);

CREATE TABLE IF NOT EXISTS operational_alerts (
  id uuid PRIMARY KEY,
  point_id text NOT NULL REFERENCES festival_points (id) ON DELETE CASCADE,
  kind alert_kind NOT NULL,
  severity alert_severity NOT NULL,
  status alert_status NOT NULL DEFAULT 'open',
  title text NOT NULL,
  message text NOT NULL,
  recommended_action text NOT NULL,
  head_count integer NOT NULL,
  estimated_wait_min double precision NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  acknowledged_at timestamptz,
  resolved_at timestamptz,
  CONSTRAINT alert_head_nonneg CHECK (head_count >= 0),
  CONSTRAINT alert_wait_nonneg CHECK (estimated_wait_min >= 0)
);

CREATE INDEX IF NOT EXISTS operational_alerts_status_created_idx
  ON operational_alerts (status, created_at DESC);

CREATE INDEX IF NOT EXISTS operational_alerts_point_kind_idx
  ON operational_alerts (point_id, kind);

-- One active incident per point and kind until it is resolved.
CREATE UNIQUE INDEX IF NOT EXISTS operational_alerts_one_active
  ON operational_alerts (point_id, kind)
  WHERE status IN ('open', 'acknowledged');
