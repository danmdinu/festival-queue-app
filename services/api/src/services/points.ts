import type { PointCategory } from "@slownib/db";
import { recommendationCategory } from "../domain/categories.js";
import type { AppDeps } from "../deps.js";

export async function listPoints(deps: AppDeps, filter: { category?: PointCategory; zone?: string; walkZone?: string }) {
  const points = await deps.repos.points.list(filter);
  return points.map((point) => ({
    id: point.id,
    stand_id: point.id,
    name: point.name,
    category: point.category,
    recommendation_category: recommendationCategory(point.category),
    subcategory: point.subcategory,
    zone: point.zone,
    walk_zone: point.walkZone,
    latitude: point.latitude,
    longitude: point.longitude,
    service_rate_per_min: point.serviceRatePerMin,
    measured_stand_service_rate: point.serviceRatePerMin,
    open_lanes: point.openLanes,
    max_lanes: point.maxLanes,
    staff_count: point.staffCount,
    capacity_unit: point.capacityUnit,
    wait_warning_min: point.waitWarningMin,
    wait_critical_min: point.waitCriticalMin,
  }));
}
