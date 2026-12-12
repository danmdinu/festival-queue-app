import { CATALOG, type CatalogRow } from "./catalog";
import type { Baseline, Category, Product, Stand } from "../types";

function legacyCategory(row: CatalogRow): Category {
  if (row.family === "food") return "mancare";
  if (row.family === "bar") return "baruri";
  if (row.family === "intrari") return "intrari";
  if (row.subcategory === "toalete") return "toalete";
  if (row.subcategory === "apa" || row.subcategory === "incarcare" || row.subcategory === "prim-ajutor") return "apa";
  if (row.subcategory === "garderoba") return "garderoba";
  return "cashless";
}

function blurb(row: CatalogRow): string {
  if (row.subcategory === "toalete") return "Grup sanitar. Intră la utilități, nu la porți.";
  if (row.subcategory === "poarta") return "Poartă sau check-in. Fără toalete.";
  if (row.subcategory === "apa") return "Apă gratuită.";
  if (row.subcategory === "incarcare") return "Punct de încărcare telefoane.";
  if (row.subcategory === "prim-ajutor") return "Punct medical.";
  if (row.subcategory === "cashless") return "Încărcare brățară cashless. Nu intră în venitul de mâncare și bar.";
  if (row.subcategory === "garderoba") return "Predare bagaje.";
  return row.family === "food" ? "Stand de mâncare." : "Bar.";
}

function baseline(row: CatalogRow): Baseline {
  const seller = row.family === "food" || row.family === "bar";
  const picked = seller ? Math.round(row.rate * 15) : 0;
  const placed = seller ? picked + row.backlog : 0;
  return {
    queueCount: row.queue,
    serviceRatePerMin: row.rate,
    ordersPlaced15: placed,
    ordersPicked15: picked,
    cameraServed15: picked,
    capacity15: Math.max(row.open, 1) * 15,
  };
}

function products(row: CatalogRow): Product[] {
  if (!(row.price > 0) || !(row.sold > 0)) return [];
  const picked = Math.round(row.rate * 15);
  return [
    {
      id: `${row.id}-produs`,
      name: row.family === "food" ? "Meniu" : "Băutură",
      priceRon: row.price,
      unitsSold: row.sold,
      units15: picked,
      baseline15: picked,
    },
  ];
}

export const STAND_IDS = CATALOG.map((row) => row.id);

export function seedWaitTrail(stands: Stand[]): Record<string, number[]> {
  const trail: Record<string, number[]> = {};
  const factors = [0.82, 0.9, 0.96, 1.08, 1.03, 0.94, 0.98, 1];
  for (const stand of stands) {
    const wait = stand.baseline.queueCount / Math.max(0.2, stand.baseline.serviceRatePerMin);
    trail[stand.id] = factors.map((factor) => Math.round(wait * factor * 10) / 10);
  }
  return trail;
}

export function createStands(now: string): Stand[] {
  const stands = CATALOG.map((row, index): Stand => {
    const liveBase = baseline(row);
    return {
      id: row.id,
      name: row.name,
      zone: row.zone,
      category: legacyCategory(row),
      family: row.family,
      subcategory: row.subcategory,
      blurb: blurb(row),
      item: row.family === "food" ? "Meniu" : row.family === "bar" ? "Băutură" : "",
      priceRon: row.price,
      avgTicketRon: row.family === "food" || row.family === "bar" ? row.price : 0,
      x: (index * 17) % 100,
      y: (index * 29) % 100,
      baseline: liveBase,
      capacity: {
        open: row.open,
        max: row.max,
        staff: row.staff,
        recommended: row.max,
        unit: row.unit,
      },
      live: {
        ...liveBase,
        shiftedIn: 0,
        products: products(row),
        camera: {
          cameraId: `cam-${row.id}`,
          cameraAngle: "frontal",
          rawDetectorCount: row.queue,
          calibrationFactor: 1.2,
          status: row.queue / row.rate >= 12 ? "red" : row.queue / row.rate >= 5 ? "yellow" : "green",
          confidenceNote: "flux live simulat",
          detector: "demo",
          standName: row.name,
          online: true,
          updatedAt: now,
        },
      },
    };
  });

  const families = ["food", "bar", "intrari", "utilitati"] as const;
  for (const family of families) {
    const count = stands.filter((stand) => stand.family === family).length;
    if (count < 12 || count > 20) throw new Error(`${family}: ${count} puncte`);
  }
  for (const stand of stands) {
    if (stand.subcategory === "toalete" && stand.family !== "utilitati") {
      throw new Error(`${stand.id} nu e în utilități`);
    }
    if (stand.live.ordersPicked15 > stand.live.ordersPlaced15) {
      throw new Error(`${stand.id} are mai multe comenzi preluate decât date`);
    }
  }
  return stands;
}
