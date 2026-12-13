import type { FestivalPoint } from "@slownib/db";
import type { AppDeps } from "../deps.js";
import { HttpError } from "../domain/httpError.js";
import {
  recommendAlternatives,
  type CandidatePoint,
  type RankedAlternative,
} from "../domain/nibiRecommendationEngine.js";
import { buildLiveBoard, type LiveQueueDto } from "./liveQueue.js";

function toCandidate(point: FestivalPoint, row: LiveQueueDto | undefined): CandidatePoint {
  return {
    id: point.id,
    name: point.name,
    category: point.category,
    subcategory: point.subcategory,
    zone: point.zone,
    walkZone: point.walkZone,
    latitude: point.latitude,
    longitude: point.longitude,
    estimatedWaitMin: row?.wait_minutes ?? 0,
  };
}

export function rankForPoint(
  points: FestivalPoint[],
  board: LiveQueueDto[],
  originId: string,
  latitude?: number,
  longitude?: number,
): { origin: CandidatePoint; recommendations: RankedAlternative[] } {
  const point = points.find((item) => item.id === originId);
  if (!point) throw new HttpError(404, "point_not_found", `Unknown festival point ${originId}`);
  const byId = new Map(board.map((row) => [row.point_id, row]));
  const origin = toCandidate(point, byId.get(point.id));
  const recommendations = recommendAlternatives({
    origin,
    originLatitude: latitude ?? point.latitude,
    originLongitude: longitude ?? point.longitude,
    candidates: points.map((item) => toCandidate(item, byId.get(item.id))),
  });
  return { origin, recommendations };
}

export async function recommendForPoint(
  deps: AppDeps,
  input: { pointId: string; latitude?: number; longitude?: number },
) {
  const [points, board] = await Promise.all([deps.repos.points.list(), buildLiveBoard(deps)]);
  const ranked = rankForPoint(points, board, input.pointId, input.latitude, input.longitude);
  const best = ranked.recommendations[0] ?? null;
  return {
    from_stand_id: ranked.origin.id,
    to_stand_id: best?.pointId ?? null,
    from_wait_minutes: ranked.origin.estimatedWaitMin,
    to_wait_minutes: best?.estimatedWaitMinutes ?? null,
    reason: best?.reason ?? "no faster alternative",
    origin: {
      point_id: ranked.origin.id,
      stand_id: ranked.origin.id,
      name: ranked.origin.name,
      category: ranked.origin.category,
      zone: ranked.origin.zone,
      latitude: input.latitude ?? ranked.origin.latitude,
      longitude: input.longitude ?? ranked.origin.longitude,
      estimated_wait_min: ranked.origin.estimatedWaitMin,
      from_wait_minutes: ranked.origin.estimatedWaitMin,
    },
    recommendations: ranked.recommendations.map((item) => ({
      point_id: item.pointId,
      stand_id: item.pointId,
      to_stand_id: item.pointId,
      name: item.name,
      category: item.category,
      recommendation_category: item.recommendationCategory,
      subcategory: item.subcategory,
      zone: item.zone,
      walk_zone: item.walkZone,
      distance_meters: item.distanceMeters,
      walking_minutes: item.walkingMinutes,
      estimated_wait_minutes: item.estimatedWaitMinutes,
      to_wait_minutes: item.estimatedWaitMinutes,
      total_minutes: item.totalMinutes,
      minutes_saved: item.minutesSaved,
      reason: item.reason,
      explanation: item.explanation,
    })),
  };
}
