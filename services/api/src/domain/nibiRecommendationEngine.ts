import type { PointCategory } from "@slownib/db";
import { recommendationCategory, type RecommendationCategory } from "./categories.js";
import { distanceMeters } from "./geo.js";
import { roundTo } from "./round.js";

export const WALK_METERS_PER_MINUTE = 70;

export type CandidatePoint = {
  id: string;
  name: string;
  category: PointCategory;
  subcategory: string;
  zone: string;
  walkZone: string;
  latitude: number;
  longitude: number;
  estimatedWaitMin: number;
};

export type RankedAlternative = {
  pointId: string;
  name: string;
  category: PointCategory;
  recommendationCategory: RecommendationCategory;
  subcategory: string;
  zone: string;
  walkZone: string;
  distanceMeters: number;
  walkingMinutes: number;
  estimatedWaitMinutes: number;
  totalMinutes: number;
  minutesSaved: number;
  reason: string;
  explanation: string;
};

export function recommendAlternatives(input: {
  origin: CandidatePoint;
  originLatitude: number;
  originLongitude: number;
  candidates: CandidatePoint[];
  limit?: number;
  walkMetersPerMinute?: number;
}): RankedAlternative[] {
  const speed = input.walkMetersPerMinute ?? WALK_METERS_PER_MINUTE;
  const originCategory = recommendationCategory(input.origin.category);
  const scored: Array<RankedAlternative & { totalRaw: number; walkRaw: number }> = [];

  for (const candidate of input.candidates) {
    if (candidate.id === input.origin.id) continue;
    if (recommendationCategory(candidate.category) !== originCategory) continue;
    if (input.origin.category === "utilities" && candidate.subcategory !== input.origin.subcategory) continue;

    const distance = distanceMeters(
      { latitude: input.originLatitude, longitude: input.originLongitude },
      { latitude: candidate.latitude, longitude: candidate.longitude },
    );
    const walking = distance / speed;
    const total = walking + candidate.estimatedWaitMin;
    const saved = input.origin.estimatedWaitMin - total;
    if (!(saved > 0.05)) continue;

    const walkingMinutes = roundTo(walking, 1);
    const estimatedWaitMinutes = roundTo(candidate.estimatedWaitMin, 1);
    const totalMinutes = roundTo(total, 1);
    const minutesSaved = roundTo(saved, 1);
    const sameZone = candidate.zone === input.origin.zone;
    const reason = sameZone ? "same zone, shorter wait" : "shorter total time (walk + wait)";
    const explanation =
      `Redirect from ${input.origin.name} (${roundTo(input.origin.estimatedWaitMin, 1)} min wait) ` +
      `to ${candidate.name}: ${walkingMinutes} min walk + ${estimatedWaitMinutes} min queue = ${totalMinutes} min, ` +
      `about ${minutesSaved} min saved.`;

    scored.push({
      pointId: candidate.id,
      name: candidate.name,
      category: candidate.category,
      recommendationCategory: originCategory,
      subcategory: candidate.subcategory,
      zone: candidate.zone,
      walkZone: candidate.walkZone,
      distanceMeters: Math.round(distance),
      walkingMinutes,
      estimatedWaitMinutes,
      totalMinutes,
      minutesSaved,
      reason,
      explanation,
      totalRaw: total,
      walkRaw: walking,
    });
  }

  scored.sort((a, b) => a.totalRaw - b.totalRaw || a.walkRaw - b.walkRaw || a.name.localeCompare(b.name, "ro"));
  return scored.slice(0, input.limit ?? 3).map(({ totalRaw, walkRaw, ...alternative }) => {
    void totalRaw;
    void walkRaw;
    return alternative;
  });
}
