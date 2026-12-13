import { randomUUID } from "node:crypto";
import { Prisma, PrismaClient } from "@prisma/client";
import type {
  AlertDraft,
  AlertKind,
  AlertSeverity,
  AlertStatus,
  CameraNode,
  CameraStatus,
  CashlessTransactionBatch,
  EstimationSource,
  FestivalPoint,
  OperationalAlert,
  PointCategory,
  QueueSnapshot,
  RoiPolygon,
} from "../types.js";
import type { AlertListFilter, PointFilter, Repositories, SavedAlert } from "./contracts.js";

const SEVERITY_RANK: Record<AlertSeverity, number> = { critical: 0, warning: 1, info: 2 };
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type SnapshotSql = {
  id: string;
  camera_id: string;
  point_id: string;
  captured_at: Date;
  head_count: number;
  density_score: number;
  confidence: number;
  estimated_wait_min: number;
  estimation_source: EstimationSource;
  effective_service_rate_per_min: number;
  ingested_at: Date;
};

function asPolygon(value: Prisma.JsonValue): RoiPolygon {
  if (!Array.isArray(value)) return [];
  return value.map((ring) => (Array.isArray(ring) ? ring.map((coord) => Number(coord)) : []));
}

function decimalToNumber(value: Prisma.Decimal | number | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "number") return value;
  return value.toNumber();
}

function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

function mapPoint(row: {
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
}): FestivalPoint {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    subcategory: row.subcategory,
    zone: row.zone,
    walkZone: row.walkZone,
    latitude: row.latitude,
    longitude: row.longitude,
    serviceRatePerMin: row.serviceRatePerMin,
    openLanes: row.openLanes,
    maxLanes: row.maxLanes,
    staffCount: row.staffCount,
    capacityUnit: row.capacityUnit,
    waitWarningMin: row.waitWarningMin,
    waitCriticalMin: row.waitCriticalMin,
  };
}

function mapCamera(row: {
  id: string;
  cameraId: string;
  pointId: string;
  snapshotIntervalSec: number;
  roiPolygonJson: Prisma.JsonValue;
  status: CameraStatus;
  lastSeenAt: Date | null;
}): CameraNode {
  return {
    id: row.id,
    cameraId: row.cameraId,
    pointId: row.pointId,
    snapshotIntervalSec: row.snapshotIntervalSec,
    roiPolygon: asPolygon(row.roiPolygonJson),
    status: row.status,
    lastSeenAt: row.lastSeenAt,
  };
}

function mapSnapshot(row: SnapshotSql): QueueSnapshot {
  return {
    id: row.id,
    cameraId: row.camera_id,
    pointId: row.point_id,
    capturedAt: row.captured_at,
    headCount: row.head_count,
    densityScore: row.density_score,
    confidence: row.confidence,
    estimatedWaitMin: row.estimated_wait_min,
    estimationSource: row.estimation_source,
    effectiveServiceRatePerMin: row.effective_service_rate_per_min,
    ingestedAt: row.ingested_at,
  };
}

function mapSnapshotModel(row: {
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
}): QueueSnapshot {
  return {
    id: row.id,
    cameraId: row.cameraId,
    pointId: row.pointId,
    capturedAt: row.capturedAt,
    headCount: row.headCount,
    densityScore: row.densityScore,
    confidence: row.confidence,
    estimatedWaitMin: row.estimatedWaitMin,
    estimationSource: row.estimationSource,
    effectiveServiceRatePerMin: row.effectiveServiceRatePerMin,
    ingestedAt: row.ingestedAt,
  };
}

function mapBatch(row: {
  id: string;
  sourceSystem: string;
  pointId: string;
  windowStart: Date;
  windowEnd: Date;
  transactionCount: number;
  servedCount: number;
  grossAmountRon: Prisma.Decimal | null;
  derivedServiceRatePerMin: number;
  externalBatchId: string | null;
  receivedAt: Date;
}): CashlessTransactionBatch {
  return {
    id: row.id,
    sourceSystem: row.sourceSystem,
    pointId: row.pointId,
    windowStart: row.windowStart,
    windowEnd: row.windowEnd,
    transactionCount: row.transactionCount,
    servedCount: row.servedCount,
    grossAmountRon: decimalToNumber(row.grossAmountRon),
    derivedServiceRatePerMin: row.derivedServiceRatePerMin,
    externalBatchId: row.externalBatchId,
    receivedAt: row.receivedAt,
  };
}

function mapAlert(row: {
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
}): OperationalAlert {
  return { ...row };
}

function sortAlerts(alerts: OperationalAlert[]): OperationalAlert[] {
  return [...alerts].sort(
    (a, b) =>
      SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity] ||
      b.createdAt.getTime() - a.createdAt.getTime(),
  );
}

export async function createPostgresRepositories(databaseUrl: string): Promise<Repositories> {
  const prisma = new PrismaClient({
    datasources: { db: { url: databaseUrl } },
    log: ["error"],
  });
  await prisma.$connect();

  async function findActive(pointId: string, kind: AlertKind) {
    return prisma.operationalAlert.findFirst({
      where: { pointId, kind, status: { in: ["open", "acknowledged"] } },
    });
  }

  return {
    mode: "postgres",
    async ping() {
      await prisma.$queryRaw`SELECT 1`;
    },
    async close() {
      await prisma.$disconnect();
    },
    async deleteTelemetry() {
      await prisma.$transaction([
        prisma.operationalAlert.deleteMany(),
        prisma.queueSnapshot.deleteMany(),
        prisma.cashlessTransactionBatch.deleteMany(),
      ]);
    },
    points: {
      async list(filter?: PointFilter) {
        const rows = await prisma.festivalPoint.findMany({
          where: {
            category: filter?.category,
            zone: filter?.zone,
            walkZone: filter?.walkZone,
          },
          orderBy: { name: "asc" },
        });
        return rows.map(mapPoint);
      },
      async getById(id) {
        const row = await prisma.festivalPoint.findUnique({ where: { id } });
        return row ? mapPoint(row) : null;
      },
      async upsertMany(points) {
        await prisma.$transaction(
          points.map((point) =>
            prisma.festivalPoint.upsert({
              where: { id: point.id },
              create: point,
              update: {
                name: point.name,
                category: point.category,
                subcategory: point.subcategory,
                zone: point.zone,
                walkZone: point.walkZone,
                latitude: point.latitude,
                longitude: point.longitude,
                serviceRatePerMin: point.serviceRatePerMin,
                openLanes: point.openLanes,
                maxLanes: point.maxLanes,
                staffCount: point.staffCount,
                capacityUnit: point.capacityUnit,
                waitWarningMin: point.waitWarningMin,
                waitCriticalMin: point.waitCriticalMin,
              },
            }),
          ),
        );
      },
    },
    cameras: {
      async list() {
        const rows = await prisma.cameraNode.findMany({ orderBy: { cameraId: "asc" } });
        return rows.map(mapCamera);
      },
      async getByCameraId(cameraId) {
        const row = await prisma.cameraNode.findUnique({ where: { cameraId } });
        return row ? mapCamera(row) : null;
      },
      async upsertMany(cameras) {
        await prisma.$transaction(
          cameras.map((camera) =>
            prisma.cameraNode.upsert({
              where: { cameraId: camera.cameraId },
              create: {
                id: camera.id,
                cameraId: camera.cameraId,
                pointId: camera.pointId,
                snapshotIntervalSec: camera.snapshotIntervalSec,
                roiPolygonJson: camera.roiPolygon as Prisma.InputJsonValue,
                status: camera.status,
                lastSeenAt: camera.lastSeenAt,
              },
              update: {
                pointId: camera.pointId,
                snapshotIntervalSec: camera.snapshotIntervalSec,
                roiPolygonJson: camera.roiPolygon as Prisma.InputJsonValue,
              },
            }),
          ),
        );
      },
      async markSeen(cameraId, seenAt, status) {
        const current = await prisma.cameraNode.findUnique({ where: { cameraId } });
        if (!current) return null;
        if (current.lastSeenAt && seenAt < current.lastSeenAt) return mapCamera(current);
        const updated = await prisma.cameraNode.update({
          where: { cameraId },
          data: { status, lastSeenAt: seenAt },
        });
        return mapCamera(updated);
      },
    },
    snapshots: {
      async insert(snapshot) {
        const created = await prisma.queueSnapshot.create({ data: snapshotData(snapshot) });
        return mapSnapshotModel(created);
      },
      async insertIfAbsent(snapshot) {
        const existing = await prisma.queueSnapshot.findFirst({
          where: { pointId: snapshot.pointId },
          select: { id: true },
        });
        if (existing) return "skipped";
        try {
          await prisma.queueSnapshot.create({ data: snapshotData(snapshot) });
          return "inserted";
        } catch (error) {
          if (isUniqueViolation(error)) return "skipped";
          throw error;
        }
      },
      async latestForPoint(pointId) {
        const rows = await prisma.$queryRaw<SnapshotSql[]>`
          SELECT id, camera_id, point_id, captured_at, head_count, density_score, confidence,
                 estimated_wait_min, estimation_source, effective_service_rate_per_min, ingested_at
          FROM queue_snapshots
          WHERE point_id = ${pointId}
          ORDER BY captured_at DESC, ingested_at DESC
          LIMIT 1
        `;
        const row = rows[0];
        return row ? mapSnapshot(row) : null;
      },
      async latestPerPoint() {
        const rows = await prisma.$queryRaw<SnapshotSql[]>`
          SELECT DISTINCT ON (point_id)
                 id, camera_id, point_id, captured_at, head_count, density_score, confidence,
                 estimated_wait_min, estimation_source, effective_service_rate_per_min, ingested_at
          FROM queue_snapshots
          ORDER BY point_id, captured_at DESC, ingested_at DESC
        `;
        return rows.map(mapSnapshot);
      },
    },
    cashless: {
      async findByExternalBatchId(externalBatchId) {
        const row = await prisma.cashlessTransactionBatch.findUnique({ where: { externalBatchId } });
        return row ? mapBatch(row) : null;
      },
      async insert(batch) {
        if (batch.externalBatchId) {
          const existing = await prisma.cashlessTransactionBatch.findUnique({
            where: { externalBatchId: batch.externalBatchId },
          });
          if (existing) return { batch: mapBatch(existing), idempotent: true };
        }
        try {
          const created = await prisma.cashlessTransactionBatch.create({ data: batchData(batch) });
          return { batch: mapBatch(created), idempotent: false };
        } catch (error) {
          if (batch.externalBatchId && isUniqueViolation(error)) {
            const existing = await prisma.cashlessTransactionBatch.findUnique({
              where: { externalBatchId: batch.externalBatchId },
            });
            if (existing) return { batch: mapBatch(existing), idempotent: true };
          }
          throw error;
        }
      },
      async insertIfAbsent(batch) {
        if (batch.externalBatchId) {
          const existing = await prisma.cashlessTransactionBatch.findUnique({
            where: { externalBatchId: batch.externalBatchId },
            select: { id: true },
          });
          if (existing) return "skipped";
        }
        try {
          await prisma.cashlessTransactionBatch.create({ data: batchData(batch) });
          return "inserted";
        } catch (error) {
          if (isUniqueViolation(error)) return "skipped";
          throw error;
        }
      },
      async listInWindow(from, to) {
        const rows = await prisma.cashlessTransactionBatch.findMany({
          where: { windowEnd: { gte: from, lte: to } },
        });
        return rows.map(mapBatch);
      },
    },
    alerts: {
      async list(filter?: AlertListFilter) {
        const status = filter?.status ?? "open";
        const limit = filter?.limit ?? 200;
        const rows = await prisma.operationalAlert.findMany({
          where: status === "all" ? undefined : { status },
          orderBy: { createdAt: "desc" },
          take: limit,
        });
        return sortAlerts(rows.map(mapAlert)).slice(0, limit);
      },
      async findById(id) {
        if (!UUID_RE.test(id)) return null;
        const row = await prisma.operationalAlert.findUnique({ where: { id } });
        return row ? mapAlert(row) : null;
      },
      async listActiveForPoint(pointId) {
        const rows = await prisma.operationalAlert.findMany({
          where: { pointId, status: { in: ["open", "acknowledged"] } },
        });
        return rows.map(mapAlert);
      },
      async upsertOpen(draft, at): Promise<SavedAlert> {
        const existing = await findActive(draft.pointId, draft.kind);
        if (!existing) {
          try {
            const created = await prisma.operationalAlert.create({
              data: {
                id: randomUUID(),
                pointId: draft.pointId,
                kind: draft.kind,
                severity: draft.severity,
                status: "open",
                title: draft.title,
                message: draft.message,
                recommendedAction: draft.recommendedAction,
                headCount: draft.headCount,
                estimatedWaitMin: draft.estimatedWaitMin,
                createdAt: at,
              },
            });
            return { alert: mapAlert(created), created: true, escalated: false };
          } catch (error) {
            if (!isUniqueViolation(error)) throw error;
            const raced = await findActive(draft.pointId, draft.kind);
            if (!raced) throw error;
            return refreshAlert(prisma, raced, draft, at);
          }
        }
        return refreshAlert(prisma, existing, draft, at);
      },
      async acknowledge(id, at) {
        if (!UUID_RE.test(id)) return null;
        const current = await prisma.operationalAlert.findUnique({ where: { id } });
        if (!current) return null;
        if (current.status !== "open") return mapAlert(current);
        const updated = await prisma.operationalAlert.update({
          where: { id },
          data: { status: "acknowledged", acknowledgedAt: at },
        });
        return mapAlert(updated);
      },
      async resolve(id, at) {
        if (!UUID_RE.test(id)) return null;
        const current = await prisma.operationalAlert.findUnique({ where: { id } });
        if (!current) return null;
        if (current.status === "resolved") return mapAlert(current);
        const updated = await prisma.operationalAlert.update({
          where: { id },
          data: { status: "resolved", resolvedAt: at },
        });
        return mapAlert(updated);
      },
    },
  };
}

function snapshotData(snapshot: QueueSnapshot) {
  return {
    id: snapshot.id,
    cameraId: snapshot.cameraId,
    pointId: snapshot.pointId,
    capturedAt: snapshot.capturedAt,
    headCount: snapshot.headCount,
    densityScore: snapshot.densityScore,
    confidence: snapshot.confidence,
    estimatedWaitMin: snapshot.estimatedWaitMin,
    estimationSource: snapshot.estimationSource,
    effectiveServiceRatePerMin: snapshot.effectiveServiceRatePerMin,
    ingestedAt: snapshot.ingestedAt,
  };
}

function batchData(batch: CashlessTransactionBatch) {
  return {
    id: batch.id,
    sourceSystem: batch.sourceSystem,
    pointId: batch.pointId,
    windowStart: batch.windowStart,
    windowEnd: batch.windowEnd,
    transactionCount: batch.transactionCount,
    servedCount: batch.servedCount,
    grossAmountRon: batch.grossAmountRon === null ? null : batch.grossAmountRon.toFixed(2),
    derivedServiceRatePerMin: batch.derivedServiceRatePerMin,
    externalBatchId: batch.externalBatchId,
    receivedAt: batch.receivedAt,
  };
}

async function refreshAlert(
  prisma: PrismaClient,
  existing: {
    id: string;
    severity: AlertSeverity;
    status: AlertStatus;
  },
  draft: AlertDraft,
  _at: Date,
): Promise<SavedAlert> {
  const escalated = SEVERITY_RANK[draft.severity] < SEVERITY_RANK[existing.severity];
  const reopen = escalated && existing.status === "acknowledged";
  const updated = await prisma.operationalAlert.update({
    where: { id: existing.id },
    data: {
      severity: draft.severity,
      title: draft.title,
      message: draft.message,
      recommendedAction: draft.recommendedAction,
      headCount: draft.headCount,
      estimatedWaitMin: draft.estimatedWaitMin,
      ...(reopen ? { status: "open" as const, acknowledgedAt: null } : {}),
    },
  });
  return { alert: mapAlert(updated), created: false, escalated };
}
