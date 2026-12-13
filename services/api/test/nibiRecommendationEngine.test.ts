import { describe, expect, it } from "vitest";
import { recommendAlternatives, type CandidatePoint } from "../src/domain/nibiRecommendationEngine.js";

function point(overrides: Partial<CandidatePoint> & Pick<CandidatePoint, "id" | "name" | "estimatedWaitMin">): CandidatePoint {
  return {
    category: "food",
    subcategory: "stand",
    zone: "Music Spot",
    walkZone: "Music Spot",
    latitude: 43.96,
    longitude: 28.64,
    ...overrides,
  };
}

describe("nibiRecommendationEngine", () => {
  const origin = point({
    id: "food-pizzamafia",
    name: "Pizza Mafia · Music Spot",
    estimatedWaitMin: 22.5,
  });

  it("ranks a free stand in the same category by walk plus wait and explains the time saved", () => {
    const nearby = point({
      id: "food-music-2",
      name: "Music Spot · Food",
      estimatedWaitMin: 6,
      latitude: origin.latitude + 0.0001,
    });
    const far = point({
      id: "food-parc",
      name: "Parc de Distracții · Food",
      zone: "Parc de Distracții",
      estimatedWaitMin: 1,
      latitude: origin.latitude + 0.02,
    });
    const bar = point({
      id: "bar-music",
      name: "Bar Music Spot",
      category: "bar",
      estimatedWaitMin: 0,
    });

    const ranked = recommendAlternatives({
      origin,
      originLatitude: origin.latitude,
      originLongitude: origin.longitude,
      candidates: [origin, nearby, far, bar],
    });

    expect(ranked.map((item) => item.pointId)).toEqual(["food-music-2"]);
    expect(ranked[0]?.reason).toBe("same zone, shorter wait");
    expect(ranked[0]?.explanation).toContain("Pizza Mafia · Music Spot");
    expect(ranked[0]?.explanation).toContain("Music Spot · Food");
    expect(ranked[0]?.explanation).toContain("min saved");
    expect(ranked[0]?.minutesSaved).toBeGreaterThan(10);
    expect(ranked[0]?.totalMinutes).toBeLessThan(origin.estimatedWaitMin);
  });

  it("keeps utility recommendations inside the same kind of utility", () => {
    const toilets = point({
      id: "wc-arena",
      name: "Toalete NIBIRU Arena",
      category: "utilities",
      subcategory: "toalete",
      zone: "NIBIRU Arena",
      estimatedWaitMin: 20,
    });
    const otherToilets = point({
      id: "wc-berarie",
      name: "Toalete Berăria Nibiru",
      category: "utilities",
      subcategory: "toalete",
      zone: "Berăria Nibiru",
      estimatedWaitMin: 1,
      latitude: toilets.latitude + 0.001,
    });
    const water = point({
      id: "apa-arena",
      name: "Apă NIBIRU Arena",
      category: "utilities",
      subcategory: "apa",
      zone: "NIBIRU Arena",
      estimatedWaitMin: 0,
    });

    const ranked = recommendAlternatives({
      origin: toilets,
      originLatitude: toilets.latitude,
      originLongitude: toilets.longitude,
      candidates: [toilets, otherToilets, water],
    });

    expect(ranked.map((item) => item.pointId)).toEqual(["wc-berarie"]);
    expect(ranked[0]?.subcategory).toBe("toalete");
  });

  it("returns no redirect when every alternative is slower once walking is included", () => {
    const far = point({
      id: "food-parc",
      name: "Parc de Distracții · Food",
      zone: "Parc de Distracții",
      estimatedWaitMin: 20,
      latitude: origin.latitude + 0.05,
    });
    const ranked = recommendAlternatives({
      origin,
      originLatitude: origin.latitude,
      originLongitude: origin.longitude,
      candidates: [origin, far],
    });
    expect(ranked).toEqual([]);
  });
});
