import type { AlertDraft, FestivalPoint, OperationalAlert } from "@slownib/db";
import { detectAlerts, type AlertPoint } from "../domain/alertEngine.js";
import type { AppDeps } from "../deps.js";
import { rankForPoint } from "./recommendations.js";
import { buildLiveBoard, type LiveQueueDto } from "./liveQueue.js";

export type AlertDto = {
  id: string;
  point_id: string;
  stand_id: string;
  point_name: string;
  zone: string;
  kind: OperationalAlert["kind"];
  severity: OperationalAlert["severity"];
  status: OperationalAlert["status"];
  title: string;
  message: string;
  recommended_action: string;
  head_count: number;
  estimated_wait_min: number;
  created_at: string;
  acknowledged_at: string | null;
  resolved_at: string | null;
};

function toAlertPoint(point: FestivalPoint): AlertPoint {
  return {
    id: point.id,
    name: point.name,
    category: point.category,
    subcategory: point.subcategory,
    zone: point.zone,
    openLanes: point.openLanes,
    waitWarningMin: point.waitWarningMin,
    waitCriticalMin: point.waitCriticalMin,
  };
}

export function toAlertDto(alert: OperationalAlert, point: FestivalPoint | undefined): AlertDto {
  return {
    id: alert.id,
    point_id: alert.pointId,
    stand_id: alert.pointId,
    point_name: point?.name ?? alert.pointId,
    zone: point?.zone ?? "",
    kind: alert.kind,
    severity: alert.severity,
    status: alert.status,
    title: alert.title,
    message: alert.message,
    recommended_action: alert.recommendedAction,
    head_count: alert.headCount,
    estimated_wait_min: alert.estimatedWaitMin,
    created_at: alert.createdAt.toISOString(),
    acknowledged_at: alert.acknowledgedAt?.toISOString() ?? null,
    resolved_at: alert.resolvedAt?.toISOString() ?? null,
  };
}

function draftsFor(points: FestivalPoint[], board: LiveQueueDto[], row: LiveQueueDto): AlertDraft[] {
  const point = points.find((item) => item.id === row.point_id);
  if (!point) return [];
  const ranked = rankForPoint(points, board, point.id);
  const best = ranked.recommendations[0];
  return detectAlerts({
    point: toAlertPoint(point),
    headCount: row.people_in_queue,
    densityScore: row.density_score,
    estimatedWaitMin: row.wait_minutes,
    alternative: best ? { name: best.name, totalMinutes: best.totalMinutes } : null,
  });
}

async function applyDrafts(deps: AppDeps, points: FestivalPoint[], board: LiveQueueDto[], pointId: string) {
  const row = board.find((item) => item.point_id === pointId);
  const drafts = row ? draftsFor(points, board, row) : [];
  const kinds = new Set(drafts.map((draft) => draft.kind));
  const opened = [];
  for (const draft of drafts) {
    const saved = await deps.repos.alerts.upsertOpen(draft, deps.clock());
    if (saved.created || saved.escalated) opened.push(saved.alert);
  }
  const active = await deps.repos.alerts.listActiveForPoint(pointId);
  for (const alert of active) {
    if (!kinds.has(alert.kind)) await deps.repos.alerts.resolve(alert.id, deps.clock());
  }
  const byId = new Map(points.map((point) => [point.id, point]));
  return {
    row: row ?? null,
    opened: opened.map((alert) => toAlertDto(alert, byId.get(alert.pointId))),
  };
}

export async function reconcilePoint(deps: AppDeps, pointId: string) {
  const [points, board] = await Promise.all([deps.repos.points.list(), buildLiveBoard(deps)]);
  return applyDrafts(deps, points, board, pointId);
}

export async function reconcileAll(deps: AppDeps): Promise<void> {
  const [points, board] = await Promise.all([deps.repos.points.list(), buildLiveBoard(deps)]);
  for (const point of points) {
    await applyDrafts(deps, points, board, point.id);
  }
}

export async function listAlerts(deps: AppDeps, status: OperationalAlert["status"] | "all") {
  const [alerts, points] = await Promise.all([
    deps.repos.alerts.list({ status, limit: 200 }),
    deps.repos.points.list(),
  ]);
  const byId = new Map(points.map((point) => [point.id, point]));
  return alerts.map((alert) => toAlertDto(alert, byId.get(alert.pointId)));
}

export async function acknowledgeAlert(deps: AppDeps, id: string) {
  const alert = await deps.repos.alerts.acknowledge(id, deps.clock());
  if (!alert) return null;
  const point = await deps.repos.points.getById(alert.pointId);
  return toAlertDto(alert, point ?? undefined);
}
