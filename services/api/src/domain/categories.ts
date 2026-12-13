import type { PointCategory } from "@slownib/db";

export type RecommendationCategory = "food&beverage" | "bar" | "entry" | "utilities";

const ALIASES: Record<string, PointCategory> = {
  food: "food",
  "food&beverage": "food",
  food_and_beverage: "food",
  bar: "bar",
  entry: "entry",
  entries: "entry",
  gate: "entry",
  gates: "entry",
  intrari: "entry",
  utilities: "utilities",
  utility: "utilities",
  utilitati: "utilities",
};

export function recommendationCategory(category: PointCategory): RecommendationCategory {
  if (category === "food") return "food&beverage";
  return category;
}

export function parsePointCategory(value: string): PointCategory | null {
  return ALIASES[value.trim().toLowerCase()] ?? null;
}
