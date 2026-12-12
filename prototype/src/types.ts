export type Category = "mancare" | "baruri" | "cashless" | "intrari";

export type Mode = "ops" | "participant";

export type TelemetrySource = "sim" | "poc";

export type CameraStatus = "green" | "yellow" | "red";

export type Baseline = {
  queueCount: number;
  serviceRatePerMin: number;
  ordersPlaced15: number;
  ordersPicked15: number;
  cameraServed15: number;
  capacity15: number;
};

export type CameraMeta = {
  cameraId: string;
  cameraAngle: string;
  rawDetectorCount: number;
  calibrationFactor: number;
  status: CameraStatus;
  confidenceNote: string;
  detector: string;
  standName: string;
  reportedWait: number | null;
  updatedAt: string;
};

export type LiveMetrics = Baseline & {
  shiftedIn: number;
  camera: CameraMeta;
};

export type Stand = {
  id: string;
  name: string;
  zone: string;
  category: Category;
  blurb: string;
  item: string;
  priceRon: number;
  avgTicketRon: number;
  x: number;
  y: number;
  cameraPreview?: "pizza" | "entry";
  baseline: Baseline;
  live: LiveMetrics;
};

export type Promo = {
  active: boolean;
  discount: number;
};

export type Claim = {
  id: string;
  standId: string;
  standName: string;
  discount: number;
  qty: number;
  totalRon: number;
  at: string;
};

/** Exact payload emitted by the camera module. Input may omit fields other than stand_id. */
export type CameraPayload = {
  stand_id: string;
  stand_name?: string;
  camera_id?: string;
  camera_angle?: string;
  queue_count?: number;
  raw_detector_count?: number;
  calibration_factor?: number;
  lambda_per_min?: number;
  wait_minutes?: number;
  status?: CameraStatus;
  confidence_note?: string;
  detector?: string;
  updated_at?: string;
};

export type CameraContract = {
  stand_id: string;
  stand_name: string;
  camera_id: string;
  camera_angle: string;
  queue_count: number;
  raw_detector_count: number;
  calibration_factor: number;
  lambda_per_min: number;
  wait_minutes: number;
  status: CameraStatus;
  confidence_note: string;
  detector: string;
  updated_at: string;
};

export type Delta = {
  queue: number;
  orders: number;
};

export type AppState = {
  mode: Mode;
  stands: Stand[];
  promos: Record<string, Promo>;
  liveSim: boolean;
  redistribute: boolean;
  telemetrySource: TelemetrySource;
  pocMessage: string;
  shiftSummary: string;
  deltas: Record<string, Delta>;
  claims: Claim[];
  updatedAt: string;
};
