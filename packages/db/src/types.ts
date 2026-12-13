export type PointCategory = "food" | "bar" | "entry" | "utilities";

export type CameraStatus = "online" | "degraded" | "offline";

export type EstimationSource = "service_rate_day1" | "cashless_calibrated";

export type AlertSeverity = "info" | "warning" | "critical";

export type AlertStatus = "open" | "acknowledged" | "resolved";

export type AlertKind = "wait_threshold" | "crowd_surge";

export type RoiPolygon = number[][];

/** Official festival point. `serviceRatePerMin` is the day-1 measured stand throughput. */
export type FestivalPoint = {
  id: string;
  name: string;
  category: PointCategory;
  subcategory: string;
  zone: string;
  walkZone: string;
  latitude: number;
  longitude: number;
  serviceRatePerMin: number;
  openLanes: number;
  maxLanes: number;
  staffCount: number;
  capacityUnit: string;
  waitWarningMin: number;
  waitCriticalMin: number;
};

export type CameraNode = {
  id: string;
  cameraId: string;
  pointId: string;
  snapshotIntervalSec: number;
  roiPolygon: RoiPolygon;
  status: CameraStatus;
  lastSeenAt: Date | null;
};

export type QueueSnapshot = {
  id: string;
  cameraId: string;
  pointId: string;
  capturedAt: Date;
  headCount: number;
  densityScore: number;
  confidence: number;
  estimatedWaitMin: number;
  estimationSource: EstimationSource;
  effectiveServiceRatePerMin: number;
  ingestedAt: Date;
};

export type CashlessTransactionBatch = {
  id: string;
  sourceSystem: string;
  pointId: string;
  windowStart: Date;
  windowEnd: Date;
  transactionCount: number;
  servedCount: number;
  grossAmountRon: number | null;
  derivedServiceRatePerMin: number;
  externalBatchId: string | null;
  receivedAt: Date;
};

export type OperationalAlert = {
  id: string;
  pointId: string;
  kind: AlertKind;
  severity: AlertSeverity;
  status: AlertStatus;
  title: string;
  message: string;
  recommendedAction: string;
  headCount: number;
  estimatedWaitMin: number;
  createdAt: Date;
  acknowledgedAt: Date | null;
  resolvedAt: Date | null;
};

export type AlertDraft = {
  pointId: string;
  kind: AlertKind;
  severity: AlertSeverity;
  title: string;
  message: string;
  recommendedAction: string;
  headCount: number;
  estimatedWaitMin: number;
};

export const ORGANIZER_CASHLESS_SYSTEM = "nibiru-organizer-cashless";
