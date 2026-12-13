import { randomUUID } from "node:crypto";
import { ORGANIZER_CASHLESS_SYSTEM, type QueueSnapshot } from "@slownib/db";
import type { AppDeps } from "../deps.js";
import { HttpError } from "../domain/httpError.js";
import type { NormalizedCashless, NormalizedSnapshot } from "../domain/telemetry.js";
import { assessQueue } from "../domain/waitTimeEngine.js";
import { reconcilePoint } from "./alerts.js";
import { cashlessBatchesForCapture, selectBatch } from "./liveQueue.js";

const FUTURE_SKEW_MS = 5 * 60 * 1000;

function snapshotResponse(snapshot: QueueSnapshot, measured: number) {
  return {
    id: snapshot.id,
    camera_id: snapshot.cameraId,
    point_id: snapshot.pointId,
    stand_id: snapshot.pointId,
    captured_at: snapshot.capturedAt.toISOString(),
    timestamp: snapshot.capturedAt.toISOString(),
    head_count: snapshot.headCount,
    people_in_queue: snapshot.headCount,
    density_score: snapshot.densityScore,
    confidence: snapshot.confidence,
    estimated_wait_min: snapshot.estimatedWaitMin,
    wait_minutes: snapshot.estimatedWaitMin,
    estimation_source: snapshot.estimationSource,
    rate_source: snapshot.estimationSource === "cashless_calibrated" ? "cashless" : "measured",
    effective_service_rate_per_min: snapshot.effectiveServiceRatePerMin,
    measured_stand_service_rate: measured,
  };
}

export async function ingestSnapshot(deps: AppDeps, input: NormalizedSnapshot) {
  if (input.capturedAt.getTime() > deps.clock().getTime() + FUTURE_SKEW_MS) {
    throw new HttpError(400, "timestamp_in_future", "Snapshot timestamp is too far in the future");
  }
  const point = await deps.repos.points.getById(input.pointId);
  if (!point) throw new HttpError(404, "point_not_found", `Unknown festival point ${input.pointId}`);
  const camera = await deps.repos.cameras.getByCameraId(input.cameraId);
  if (!camera) throw new HttpError(404, "camera_not_found", `Unknown camera ${input.cameraId}`);
  if (camera.pointId !== point.id) {
    throw new HttpError(409, "camera_point_mismatch", `Camera ${camera.cameraId} is bound to ${camera.pointId}`);
  }

  const batches = await cashlessBatchesForCapture(deps, input.capturedAt);
  const batch = selectBatch(point.id, input.capturedAt, batches);
  const assessment = assessQueue({
    measuredServiceRatePerMin: point.serviceRatePerMin,
    headCount: input.headCount,
    cashless: batch
      ? { servedCount: batch.servedCount, windowStart: batch.windowStart, windowEnd: batch.windowEnd }
      : null,
  });
  const snapshot: QueueSnapshot = {
    id: randomUUID(),
    cameraId: camera.cameraId,
    pointId: point.id,
    capturedAt: input.capturedAt,
    headCount: input.headCount,
    densityScore: input.densityScore,
    confidence: input.confidence,
    estimatedWaitMin: assessment.estimatedWaitMin,
    estimationSource: assessment.estimationSource,
    effectiveServiceRatePerMin: assessment.effectiveServiceRatePerMin,
    ingestedAt: deps.clock(),
  };
  const saved = await deps.repos.snapshots.insert(snapshot);
  await deps.repos.cameras.markSeen(camera.cameraId, input.capturedAt, input.confidence < 0.4 ? "degraded" : "online");
  const reconciled = await reconcilePoint(deps, point.id);
  if (reconciled.row) deps.hub.publish(reconciled.row);
  return {
    snapshot: snapshotResponse(saved, point.serviceRatePerMin),
    alerts_opened: reconciled.opened,
  };
}

export async function ingestCashless(deps: AppDeps, input: NormalizedCashless) {
  const point = await deps.repos.points.getById(input.pointId);
  if (!point) throw new HttpError(404, "point_not_found", `Unknown festival point ${input.pointId}`);
  const windowMin = (input.windowEnd.getTime() - input.windowStart.getTime()) / 60_000;
  const saved = await deps.repos.cashless.insert({
    id: randomUUID(),
    sourceSystem: ORGANIZER_CASHLESS_SYSTEM,
    pointId: point.id,
    windowStart: input.windowStart,
    windowEnd: input.windowEnd,
    transactionCount: input.transactionCount,
    servedCount: input.servedCount,
    grossAmountRon: input.grossAmountRon,
    derivedServiceRatePerMin: windowMin > 0 ? input.servedCount / windowMin : 0,
    externalBatchId: input.externalBatchId,
    receivedAt: deps.clock(),
  });
  const reconciled = await reconcilePoint(deps, point.id);
  if (reconciled.row) deps.hub.publish(reconciled.row);
  return {
    idempotent: saved.idempotent,
    batch: {
      id: saved.batch.id,
      source_system: saved.batch.sourceSystem,
      point_id: saved.batch.pointId,
      stand_id: saved.batch.pointId,
      window_start: saved.batch.windowStart.toISOString(),
      window_end: saved.batch.windowEnd.toISOString(),
      transaction_count: saved.batch.transactionCount,
      served_count: saved.batch.servedCount,
      transactions: saved.batch.servedCount,
      gross_amount_ron: saved.batch.grossAmountRon,
      derived_service_rate_per_min: saved.batch.derivedServiceRatePerMin,
      external_batch_id: saved.batch.externalBatchId,
      received_at: saved.batch.receivedAt.toISOString(),
    },
    queue: reconciled.row,
  };
}
