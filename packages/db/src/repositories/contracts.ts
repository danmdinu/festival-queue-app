import type {
  AlertDraft,
  AlertStatus,
  CameraNode,
  CameraStatus,
  CashlessTransactionBatch,
  FestivalPoint,
  OperationalAlert,
  PointCategory,
  QueueSnapshot,
} from "../types.js";

export type PointFilter = {
  category?: PointCategory;
  zone?: string;
  walkZone?: string;
};

export type FestivalPointRepository = {
  list(filter?: PointFilter): Promise<FestivalPoint[]>;
  getById(id: string): Promise<FestivalPoint | null>;
  upsertMany(points: FestivalPoint[]): Promise<void>;
};

export type CameraNodeRepository = {
  list(): Promise<CameraNode[]>;
  getByCameraId(cameraId: string): Promise<CameraNode | null>;
  upsertMany(cameras: CameraNode[]): Promise<void>;
  markSeen(cameraId: string, seenAt: Date, status: CameraStatus): Promise<CameraNode | null>;
};

export type QueueSnapshotRepository = {
  insert(snapshot: QueueSnapshot): Promise<QueueSnapshot>;
  insertIfAbsent(snapshot: QueueSnapshot): Promise<"inserted" | "skipped">;
  latestForPoint(pointId: string): Promise<QueueSnapshot | null>;
  latestPerPoint(): Promise<QueueSnapshot[]>;
};

export type CashlessRepository = {
  insert(batch: CashlessTransactionBatch): Promise<{ batch: CashlessTransactionBatch; idempotent: boolean }>;
  insertIfAbsent(batch: CashlessTransactionBatch): Promise<"inserted" | "skipped">;
  findByExternalBatchId(externalBatchId: string): Promise<CashlessTransactionBatch | null>;
  listInWindow(from: Date, to: Date): Promise<CashlessTransactionBatch[]>;
};

export type AlertListFilter = {
  status?: AlertStatus | "all";
  limit?: number;
};

export type SavedAlert = {
  alert: OperationalAlert;
  created: boolean;
  escalated: boolean;
};

export type AlertRepository = {
  list(filter?: AlertListFilter): Promise<OperationalAlert[]>;
  findById(id: string): Promise<OperationalAlert | null>;
  listActiveForPoint(pointId: string): Promise<OperationalAlert[]>;
  upsertOpen(draft: AlertDraft, at: Date): Promise<SavedAlert>;
  acknowledge(id: string, at: Date): Promise<OperationalAlert | null>;
  resolve(id: string, at: Date): Promise<OperationalAlert | null>;
};

export type RepositoryMode = "memory" | "postgres";

export type Repositories = {
  mode: RepositoryMode;
  points: FestivalPointRepository;
  cameras: CameraNodeRepository;
  snapshots: QueueSnapshotRepository;
  cashless: CashlessRepository;
  alerts: AlertRepository;
  ping(): Promise<void>;
  deleteTelemetry(): Promise<void>;
  close(): Promise<void>;
};
