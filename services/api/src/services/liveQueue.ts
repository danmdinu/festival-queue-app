import type { CashlessTransactionBatch, FestivalPoint, QueueSnapshot } from "@slownib/db";
import { recommendationCategory } from "../domain/categories.js";
import type { AppDeps } from "../deps.js";
import { roundTo } from "../domain/round.js";
import {
  assessQueue,
  cashlessMatchesCapture,
  type RateSource,
  type WaitAssessment,
} from "../domain/waitTimeEngine.js";
import type { EstimationSource, CameraStatus, PointCategory } from "@slownib/db";
import type { RecommendationCategory } from "../domain/categories.js";

export type LiveQueueDto = {
  stand_id: string;
  point_id: string;
  name: string;
  category: PointCategory;
  recommendation_category: RecommendationCategory;
  subcategory: string;
  zone: string;
  walk_zone: string;
  latitude: number;
  longitude: number;
  people_in_queue: number;
  head_count: number;
  density_score: number;
  confidence: number | null;
  measured_stand_service_rate: number;
  effective_service_rate_per_min: number;
  blend_weight: number;
  wait_minutes: number;
  estimated_wait_min: number;
  rate_source: RateSource;
  estimation_source: EstimationSource;
  people_per_open_post: number;
  open_lanes: number;
  captured_at: string | null;
  camera_id: string | null;
  camera_status: CameraStatus;
  snapshot_id: string | null;
};

function selectBatch(
  pointId: string,
  capturedAt: Date,
  batches: CashlessTransactionBatch[],
): CashlessTransactionBatch | null {
  let best: CashlessTransactionBatch | null = null;
  for (const batch of batches) {
    if (batch.pointId !== pointId) continue;
    if (!cashlessMatchesCapture(batch.windowEnd, capturedAt)) continue;
    if (!best || batch.windowEnd > best.windowEnd) best = batch;
  }
  return best;
}

export function assessmentFor(
  point: FestivalPoint,
  snapshot: QueueSnapshot | null,
  batches: CashlessTransactionBatch[],
): WaitAssessment {
  const batch = snapshot ? selectBatch(point.id, snapshot.capturedAt, batches) : null;
  return assessQueue({
    measuredServiceRatePerMin: point.serviceRatePerMin,
    headCount: snapshot?.headCount ?? 0,
    cashless: batch
      ? { servedCount: batch.servedCount, windowStart: batch.windowStart, windowEnd: batch.windowEnd }
      : null,
  });
}

function toDto(
  point: FestivalPoint,
  snapshot: QueueSnapshot | null,
  cameraStatus: CameraStatus,
  assessment: WaitAssessment,
): LiveQueueDto {
  const people = snapshot?.headCount ?? 0;
  return {
    stand_id: point.id,
    point_id: point.id,
    name: point.name,
    category: point.category,
    recommendation_category: recommendationCategory(point.category),
    subcategory: point.subcategory,
    zone: point.zone,
    walk_zone: point.walkZone,
    latitude: point.latitude,
    longitude: point.longitude,
    people_in_queue: people,
    head_count: people,
    density_score: snapshot?.densityScore ?? 0,
    confidence: snapshot?.confidence ?? null,
    measured_stand_service_rate: point.serviceRatePerMin,
    effective_service_rate_per_min: assessment.effectiveServiceRatePerMin,
    blend_weight: assessment.blendWeight,
    wait_minutes: assessment.estimatedWaitMin,
    estimated_wait_min: assessment.estimatedWaitMin,
    rate_source: assessment.rateSource,
    estimation_source: assessment.estimationSource,
    people_per_open_post: roundTo(people / Math.max(1, point.openLanes), 1),
    open_lanes: point.openLanes,
    captured_at: snapshot ? snapshot.capturedAt.toISOString() : null,
    camera_id: snapshot?.cameraId ?? null,
    camera_status: cameraStatus,
    snapshot_id: snapshot?.id ?? null,
  };
}

export async function buildLiveBoard(deps: AppDeps): Promise<LiveQueueDto[]> {
  const [points, snapshots, cameras] = await Promise.all([
    deps.repos.points.list(),
    deps.repos.snapshots.latestPerPoint(),
    deps.repos.cameras.list(),
  ]);
  const snapshotByPoint = new Map(snapshots.map((snapshot) => [snapshot.pointId, snapshot]));
  const cameraById = new Map(cameras.map((camera) => [camera.cameraId, camera]));
  let batches: CashlessTransactionBatch[] = [];
  if (snapshots.length > 0) {
    const times = snapshots.map((snapshot) => snapshot.capturedAt.getTime());
    const from = new Date(Math.min(...times) - 30 * 60 * 1000);
    const to = new Date(Math.max(...times) + 2 * 60 * 1000);
    batches = await deps.repos.cashless.listInWindow(from, to);
  }

  const rows = points.map((point) => {
    const snapshot = snapshotByPoint.get(point.id) ?? null;
    const camera = snapshot ? cameraById.get(snapshot.cameraId) : cameras.find((item) => item.pointId === point.id);
    const assessment = assessmentFor(point, snapshot, batches);
    return toDto(point, snapshot, camera?.status ?? "offline", assessment);
  });
  rows.sort(
    (a, b) => b.wait_minutes - a.wait_minutes || b.people_in_queue - a.people_in_queue || a.name.localeCompare(b.name, "ro"),
  );
  return rows;
}

export async function cashlessBatchesForCapture(deps: AppDeps, capturedAt: Date): Promise<CashlessTransactionBatch[]> {
  const from = new Date(capturedAt.getTime() - 30 * 60 * 1000);
  const to = new Date(capturedAt.getTime() + 2 * 60 * 1000);
  return deps.repos.cashless.listInWindow(from, to);
}

export { selectBatch };
