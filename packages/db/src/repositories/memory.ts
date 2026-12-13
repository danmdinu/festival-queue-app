import { randomUUID } from "node:crypto";
import type {
  AlertDraft,
  CameraNode,
  CameraStatus,
  CashlessTransactionBatch,
  FestivalPoint,
  OperationalAlert,
  QueueSnapshot,
} from "../types.js";
import type {
  AlertListFilter,
  PointFilter,
  Repositories,
  SavedAlert,
} from "./contracts.js";

type MemoryState = {
  points: Map<string, FestivalPoint>;
  cameras: Map<string, CameraNode>;
  snapshots: QueueSnapshot[];
  cashless: CashlessTransactionBatch[];
  alerts: OperationalAlert[];
};

function clone<T>(value: T): T {
  return structuredClone(value);
}

const SEVERITY_RANK = { critical: 0, warning: 1, info: 2 } as const;

function sortAlerts(alerts: OperationalAlert[]): OperationalAlert[] {
  return [...alerts].sort(
    (a, b) =>
      SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity] ||
      b.createdAt.getTime() - a.createdAt.getTime(),
  );
}

function latestSnapshot(rows: QueueSnapshot[], pointId?: string): QueueSnapshot | null {
  let best: QueueSnapshot | null = null;
  for (const row of rows) {
    if (pointId && row.pointId !== pointId) continue;
    if (
      !best ||
      row.capturedAt > best.capturedAt ||
      (row.capturedAt.getTime() === best.capturedAt.getTime() && row.ingestedAt > best.ingestedAt)
    ) {
      best = row;
    }
  }
  return best;
}

function isActive(alert: OperationalAlert): boolean {
  return alert.status === "open" || alert.status === "acknowledged";
}

export function createMemoryRepositories(): Repositories {
  const state: MemoryState = {
    points: new Map(),
    cameras: new Map(),
    snapshots: [],
    cashless: [],
    alerts: [],
  };

  return {
    mode: "memory",
    async ping() {},
    async close() {},
    async deleteTelemetry() {
      state.snapshots = [];
      state.cashless = [];
      state.alerts = [];
    },
    points: {
      async list(filter?: PointFilter) {
        let rows = [...state.points.values()];
        if (filter?.category) rows = rows.filter((point) => point.category === filter.category);
        if (filter?.zone) rows = rows.filter((point) => point.zone === filter.zone);
        if (filter?.walkZone) rows = rows.filter((point) => point.walkZone === filter.walkZone);
        rows.sort((a, b) => a.name.localeCompare(b.name, "ro"));
        return rows.map((point) => clone(point));
      },
      async getById(id) {
        const point = state.points.get(id);
        return point ? clone(point) : null;
      },
      async upsertMany(points) {
        for (const point of points) state.points.set(point.id, clone(point));
      },
    },
    cameras: {
      async list() {
        return [...state.cameras.values()]
          .sort((a, b) => a.cameraId.localeCompare(b.cameraId))
          .map((camera) => clone(camera));
      },
      async getByCameraId(cameraId) {
        const camera = state.cameras.get(cameraId);
        return camera ? clone(camera) : null;
      },
      async upsertMany(cameras) {
        for (const camera of cameras) {
          const current = state.cameras.get(camera.cameraId);
          if (!current) {
            state.cameras.set(camera.cameraId, clone(camera));
            continue;
          }
          state.cameras.set(camera.cameraId, {
            ...current,
            pointId: camera.pointId,
            snapshotIntervalSec: camera.snapshotIntervalSec,
            roiPolygon: clone(camera.roiPolygon),
          });
        }
      },
      async markSeen(cameraId: string, seenAt: Date, status: CameraStatus) {
        const current = state.cameras.get(cameraId);
        if (!current) return null;
        if (current.lastSeenAt && seenAt < current.lastSeenAt) return clone(current);
        const next = { ...current, status, lastSeenAt: seenAt };
        state.cameras.set(cameraId, next);
        return clone(next);
      },
    },
    snapshots: {
      async insert(snapshot: QueueSnapshot) {
        const stored = clone(snapshot);
        state.snapshots.push(stored);
        return clone(stored);
      },
      async insertIfAbsent(snapshot: QueueSnapshot) {
        if (latestSnapshot(state.snapshots, snapshot.pointId)) return "skipped";
        if (state.snapshots.some((row) => row.id === snapshot.id)) return "skipped";
        state.snapshots.push(clone(snapshot));
        return "inserted";
      },
      async latestForPoint(pointId) {
        const found = latestSnapshot(state.snapshots, pointId);
        return found ? clone(found) : null;
      },
      async latestPerPoint() {
        const byPoint = new Map<string, QueueSnapshot>();
        for (const row of state.snapshots) {
          const current = byPoint.get(row.pointId);
          if (
            !current ||
            row.capturedAt > current.capturedAt ||
            (row.capturedAt.getTime() === current.capturedAt.getTime() && row.ingestedAt > current.ingestedAt)
          ) {
            byPoint.set(row.pointId, row);
          }
        }
        return [...byPoint.values()].map((row) => clone(row));
      },
    },
    cashless: {
      async findByExternalBatchId(externalBatchId) {
        const found = state.cashless.find((batch) => batch.externalBatchId === externalBatchId);
        return found ? clone(found) : null;
      },
      async insert(batch: CashlessTransactionBatch) {
        if (batch.externalBatchId) {
          const existing = state.cashless.find((row) => row.externalBatchId === batch.externalBatchId);
          if (existing) return { batch: clone(existing), idempotent: true };
        }
        const stored = clone(batch);
        state.cashless.push(stored);
        return { batch: clone(stored), idempotent: false };
      },
      async insertIfAbsent(batch: CashlessTransactionBatch) {
        if (batch.externalBatchId && state.cashless.some((row) => row.externalBatchId === batch.externalBatchId)) {
          return "skipped";
        }
        if (state.cashless.some((row) => row.id === batch.id)) return "skipped";
        state.cashless.push(clone(batch));
        return "inserted";
      },
      async listInWindow(from, to) {
        return state.cashless
          .filter((batch) => batch.windowEnd >= from && batch.windowEnd <= to)
          .map((batch) => clone(batch));
      },
    },
    alerts: {
      async list(filter?: AlertListFilter) {
        const status = filter?.status ?? "open";
        const limit = filter?.limit ?? 200;
        const rows = state.alerts.filter((alert) => status === "all" || alert.status === status);
        return sortAlerts(rows)
          .slice(0, limit)
          .map((alert) => clone(alert));
      },
      async findById(id) {
        const found = state.alerts.find((alert) => alert.id === id);
        return found ? clone(found) : null;
      },
      async listActiveForPoint(pointId) {
        return state.alerts
          .filter((alert) => alert.pointId === pointId && isActive(alert))
          .map((alert) => clone(alert));
      },
      async upsertOpen(draft: AlertDraft, at: Date): Promise<SavedAlert> {
        const existing = state.alerts.find(
          (alert) => alert.pointId === draft.pointId && alert.kind === draft.kind && isActive(alert),
        );
        if (!existing) {
          const created: OperationalAlert = {
            ...draft,
            id: randomUUID(),
            status: "open",
            createdAt: at,
            acknowledgedAt: null,
            resolvedAt: null,
          };
          state.alerts.push(created);
          return { alert: clone(created), created: true, escalated: false };
        }
        const escalated = SEVERITY_RANK[draft.severity] < SEVERITY_RANK[existing.severity];
        existing.title = draft.title;
        existing.message = draft.message;
        existing.recommendedAction = draft.recommendedAction;
        existing.headCount = draft.headCount;
        existing.estimatedWaitMin = draft.estimatedWaitMin;
        existing.severity = draft.severity;
        if (escalated && existing.status === "acknowledged") {
          existing.status = "open";
          existing.acknowledgedAt = null;
        }
        return { alert: clone(existing), created: false, escalated };
      },
      async acknowledge(id, at) {
        const alert = state.alerts.find((row) => row.id === id);
        if (!alert) return null;
        if (alert.status === "open") {
          alert.status = "acknowledged";
          alert.acknowledgedAt = at;
        }
        return clone(alert);
      },
      async resolve(id, at) {
        const alert = state.alerts.find((row) => row.id === id);
        if (!alert) return null;
        if (isActive(alert)) {
          alert.status = "resolved";
          alert.resolvedAt = at;
        }
        return clone(alert);
      },
    },
  };
}
