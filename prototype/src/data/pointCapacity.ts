import type { PointCapacity } from "../types";

export const POINT_CAPACITY: Record<string, PointCapacity> = {
  "poarta-nord": { open: 4, max: 6, staff: 8, recommended: 12, unit: "porți" },
  "poarta-plaja": { open: 2, max: 3, staff: 3, recommended: 4, unit: "porți" },
  "intrare-sud": { open: 4, max: 8, staff: 6, recommended: 12, unit: "porți" },
  "acces-vip": { open: 1, max: 2, staff: 2, recommended: 3, unit: "porți" },
  "toalete-main-stage": { open: 2, max: 4, staff: 3, recommended: 8, unit: "grupuri" },
  "toalete-food-court": { open: 3, max: 4, staff: 4, recommended: 5, unit: "grupuri" },
  "topup-nord": { open: 2, max: 4, staff: 3, recommended: 6, unit: "ghișee" },
  "cashless-plaza": { open: 3, max: 4, staff: 4, recommended: 5, unit: "ghișee" },
  "apa-plaja": { open: 2, max: 3, staff: 1, recommended: 2, unit: "dozatoare" },
  "garderoba-est": { open: 2, max: 4, staff: 3, recommended: 6, unit: "ferestre" },
  "nebula-grill": { open: 2, max: 4, staff: 4, recommended: 8, unit: "case" },
  "rock-tacos": { open: 2, max: 3, staff: 3, recommended: 4, unit: "case" },
  "beach-bar": { open: 2, max: 3, staff: 2, recommended: 3, unit: "stații" },
  "main-stage-bar": { open: 3, max: 5, staff: 5, recommended: 9, unit: "stații" },
  "garden-bar": { open: 2, max: 3, staff: 2, recommended: 3, unit: "stații" },
};

export function capacityFor(id: string): PointCapacity {
  return POINT_CAPACITY[id] ?? { open: 1, max: 2, staff: 2, recommended: 3, unit: "posturi" };
}
