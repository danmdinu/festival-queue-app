import { buildSeedDataset, FESTIVAL_POINTS } from "@slownib/db";
import { describe, expect, it } from "vitest";
import { distanceMeters } from "../src/domain/geo.js";

const OFFICIAL_NAMES = [
  "Pizza Mafia · Music Spot",
  "La Mici · Food Corner Nord",
  "Burgr Factory · Food Corner Nord",
  "KFC · Food Corner Central",
  "Vitium Burgers · Food Corner Est",
  "Bar NIBIRU Arena",
  "Bar Berăria Nibiru by Ursus",
  "Acces Nord",
  "Acces Sud",
  "Toalete NIBIRU Arena",
];

describe("NIBIRU 2026 catalog", () => {
  it("seeds all 60 official points, with toilets inside utilities", () => {
    expect(FESTIVAL_POINTS).toHaveLength(60);
    for (const category of ["food", "bar", "entry", "utilities"] as const) {
      expect(FESTIVAL_POINTS.filter((point) => point.category === category)).toHaveLength(15);
    }
    expect(FESTIVAL_POINTS.map((point) => point.name)).toEqual(expect.arrayContaining(OFFICIAL_NAMES));
    const toilets = FESTIVAL_POINTS.filter((point) => point.subcategory === "toalete");
    expect(toilets.length).toBeGreaterThan(3);
    expect(toilets.every((point) => point.category === "utilities")).toBe(true);
  });

  it("keeps the measured day-1 service rates from the organizer catalog", () => {
    const rate = (id: string) => FESTIVAL_POINTS.find((point) => point.id === id)?.serviceRatePerMin;
    expect(rate("food-pizzamafia")).toBe(1.6);
    expect(rate("food-lamici")).toBe(1.6);
    expect(rate("food-burgr")).toBe(2);
    expect(rate("food-kfc")).toBe(2);
    expect(rate("food-vitium")).toBe(2);
    expect(rate("bar-arena")).toBe(1.6);
    expect(rate("bar-berarie")).toBe(1.6);
    expect(rate("gate-sud")).toBe(2);
    expect(rate("gate-nord")).toBe(3);
  });

  it("places same-zone stands within a short walk and gives every camera a 15–30s interval", () => {
    const data = buildSeedDataset();
    const pizza = FESTIVAL_POINTS.find((point) => point.id === "food-pizzamafia");
    const musicFood = FESTIVAL_POINTS.find((point) => point.id === "food-music-2");
    expect(pizza && musicFood).toBeTruthy();
    expect(distanceMeters(pizza!, musicFood!)).toBeLessThan(80);
    expect(data.cameras).toHaveLength(60);
    expect(data.cameras.every((camera) => camera.snapshotIntervalSec >= 15 && camera.snapshotIntervalSec <= 30)).toBe(true);
    expect(data.snapshots).toHaveLength(60);
    expect(data.batches[0]?.sourceSystem).toBe("nibiru-organizer-cashless");
  });
});
