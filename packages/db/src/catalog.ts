import { deterministicUuid } from "./ids.js";
import {
  ORGANIZER_CASHLESS_SYSTEM,
  type CameraNode,
  type CashlessTransactionBatch,
  type FestivalPoint,
  type PointCategory,
  type QueueSnapshot,
} from "./types.js";

/**
 * Synthetic local layout for NIBIRU 2026 at Costinești.
 * Meters are east/north of a site origin. This is a planning grid, not a surveyed GPS fix.
 */
export const SITE_ORIGIN = { latitude: 43.9572, longitude: 28.6384 };

export const SEED_CLOCK = new Date("2026-08-01T18:00:00.000Z");

const METERS_PER_DEGREE_LAT = 111_320;

type ZoneLayout = { east: number; north: number; walkZone: string };

const ZONE_LAYOUT: Record<string, ZoneLayout> = {
  "Acces Rapid Nord": { east: 0, north: 460, walkZone: "Nord" },
  "Food Corner Nord": { east: -20, north: 360, walkZone: "Nord" },
  Camping: { east: -180, north: 400, walkZone: "Nord" },
  "Music Spot": { east: -150, north: 210, walkZone: "Music Spot" },
  "Piațeta Nibiru": { east: 40, north: 250, walkZone: "Central" },
  "Food Corner Central": { east: 100, north: 180, walkZone: "Central" },
  "Food Corner Est": { east: 240, north: 170, walkZone: "Est" },
  "The Fool Stand-up Comedy": { east: 220, north: 340, walkZone: "Central" },
  "NIBIRU Arena": { east: 0, north: 80, walkZone: "Arena" },
  "Hype Play": { east: -220, north: 80, walkZone: "Vest" },
  "Muzeul Planetelor": { east: -250, north: 160, walkZone: "Vest" },
  "Berăria Nibiru": { east: 180, north: 60, walkZone: "Berărie" },
  "Parc de Distracții": { east: 280, north: 320, walkZone: "Est" },
  "Roata Panoramică": { east: 310, north: 40, walkZone: "Est" },
  "Nibiru Space Theatre": { east: 220, north: -40, walkZone: "Est" },
  "NIBIRU Central Stage": { east: -20, north: -100, walkZone: "Central Stage" },
  "Acces Rapid Sud": { east: 30, north: -30, walkZone: "Sud" },
};

type CatalogRow = {
  id: string;
  name: string;
  zone: string;
  category: PointCategory;
  subcategory: string;
  queue: number;
  rate: number;
  open: number;
  max: number;
  staff: number;
  unit: string;
};

function row(
  id: string,
  name: string,
  zone: string,
  category: PointCategory,
  subcategory: string,
  queue: number,
  rate: number,
  open: number,
  max: number,
  staff: number,
  unit: string,
): CatalogRow {
  return { id, name, zone, category, subcategory, queue, rate, open, max, staff, unit };
}

/**
 * Official NIBIRU 2026 names and day-1 rates from prototype/src/data/catalog.ts.
 * 15 food, 15 bar, 15 entry, 15 utilities.
 */
const ROWS: CatalogRow[] = [
  row("food-pizzamafia", "Pizza Mafia · Music Spot", "Music Spot", "food", "stand", 36, 1.6, 2, 4, 4, "case"),
  row("food-lamici", "La Mici · Food Corner Nord", "Food Corner Nord", "food", "stand", 30, 1.6, 2, 3, 3, "case"),
  row("food-burgr", "Burgr Factory · Food Corner Nord", "Food Corner Nord", "food", "stand", 28, 2, 2, 4, 4, "case"),
  row("food-kfc", "KFC · Food Corner Central", "Food Corner Central", "food", "stand", 24, 2, 2, 4, 4, "case"),
  row("food-vitium", "Vitium Burgers · Food Corner Est", "Food Corner Est", "food", "stand", 22, 2, 2, 4, 4, "case"),
  row("food-central-2", "Food Corner Central · Grill", "Food Corner Central", "food", "stand", 20, 2, 2, 3, 3, "case"),
  row("food-nord-2", "Food Corner Nord · Street", "Food Corner Nord", "food", "stand", 18, 2, 2, 4, 4, "case"),
  row("food-est-2", "Food Corner Est · Wrap", "Food Corner Est", "food", "stand", 16, 2, 2, 4, 4, "case"),
  row("food-piateta", "Piațeta Nibiru · Food", "Piațeta Nibiru", "food", "stand", 14, 2, 2, 4, 4, "case"),
  row("food-music-2", "Music Spot · Food", "Music Spot", "food", "stand", 12, 2, 2, 2, 2, "case"),
  row("food-arena", "NIBIRU Arena · Food", "NIBIRU Arena", "food", "stand", 10, 2, 2, 2, 2, "case"),
  row("food-berarie", "Berăria Nibiru · Food", "Berăria Nibiru", "food", "stand", 8, 2, 1, 2, 2, "case"),
  row("food-central-stage", "Central Stage · Food", "NIBIRU Central Stage", "food", "stand", 6, 2, 1, 2, 2, "case"),
  row("food-fool", "The Fool · Food", "The Fool Stand-up Comedy", "food", "stand", 4, 2, 1, 2, 2, "case"),
  row("food-parc", "Parc de Distracții · Food", "Parc de Distracții", "food", "stand", 2, 2, 1, 2, 1, "case"),

  row("bar-arena", "Bar NIBIRU Arena", "NIBIRU Arena", "bar", "stand", 32, 1.6, 3, 5, 5, "stații"),
  row("bar-berarie", "Bar Berăria Nibiru by Ursus", "Berăria Nibiru", "bar", "stand", 24, 1.6, 2, 3, 3, "stații"),
  row("bar-central", "Bar Central Stage", "NIBIRU Central Stage", "bar", "stand", 20, 2, 2, 4, 3, "stații"),
  row("bar-fool", "Bar The Fool", "The Fool Stand-up Comedy", "bar", "stand", 16, 2, 2, 4, 3, "stații"),
  row("bar-piateta", "Bar Piațeta Nibiru", "Piațeta Nibiru", "bar", "stand", 14, 2, 2, 3, 2, "stații"),
  row("bar-music", "Bar Music Spot", "Music Spot", "bar", "stand", 12, 2, 2, 4, 3, "stații"),
  row("bar-food-nord", "Bar Food Corner Nord", "Food Corner Nord", "bar", "stand", 10, 2, 2, 4, 3, "stații"),
  row("bar-food-central", "Bar Food Corner Central", "Food Corner Central", "bar", "stand", 8, 2, 1, 2, 2, "stații"),
  row("bar-food-est", "Bar Food Corner Est", "Food Corner Est", "bar", "stand", 6, 2, 1, 2, 2, "stații"),
  row("bar-hype", "Bar Hype Play", "Hype Play", "bar", "stand", 8, 4, 2, 3, 3, "stații"),
  row("bar-parc", "Bar Parc de Distracții", "Parc de Distracții", "bar", "stand", 6, 4, 1, 2, 2, "stații"),
  row("bar-muzeu", "Bar Muzeul Planetelor", "Muzeul Planetelor", "bar", "stand", 4, 4, 1, 2, 2, "stații"),
  row("bar-roata", "Bar Roata Panoramică", "Roata Panoramică", "bar", "stand", 3, 4, 1, 2, 1, "stații"),
  row("bar-theatre", "Bar Nibiru Space Theatre", "Nibiru Space Theatre", "bar", "stand", 2, 4, 1, 2, 2, "stații"),
  row("bar-camping", "Bar Camping", "Camping", "bar", "stand", 1, 4, 1, 2, 1, "stații"),

  row("gate-sud", "Acces Sud", "Acces Rapid Sud", "entry", "poarta", 48, 2, 4, 8, 6, "porți"),
  row("gate-nord", "Acces Nord", "Acces Rapid Nord", "entry", "poarta", 36, 3, 4, 6, 8, "porți"),
  row("gate-camping", "Acces Camping", "Camping", "entry", "poarta", 20, 2, 3, 6, 5, "porți"),
  row("gate-arena", "Acces NIBIRU Arena", "NIBIRU Arena", "entry", "poarta", 16, 2, 2, 4, 4, "porți"),
  row("gate-central", "Acces Central Stage", "NIBIRU Central Stage", "entry", "poarta", 12, 2, 1, 2, 2, "porți"),
  row("gate-berarie", "Acces Berăria Nibiru", "Berăria Nibiru", "entry", "poarta", 10, 2, 2, 4, 3, "porți"),
  row("gate-food-nord", "Acces Food Corner Nord", "Food Corner Nord", "entry", "poarta", 8, 2, 2, 3, 3, "porți"),
  row("gate-food-central", "Acces Food Corner Central", "Food Corner Central", "entry", "poarta", 6, 2, 1, 3, 2, "porți"),
  row("gate-food-est", "Acces Food Corner Est", "Food Corner Est", "entry", "poarta", 8, 4, 2, 4, 3, "porți"),
  row("gate-fool", "Acces The Fool", "The Fool Stand-up Comedy", "entry", "poarta", 6, 4, 2, 3, 3, "porți"),
  row("gate-music", "Acces Music Spot", "Music Spot", "entry", "poarta", 4, 4, 1, 2, 2, "porți"),
  row("gate-piateta", "Acces Piațeta Nibiru", "Piațeta Nibiru", "entry", "poarta", 3, 4, 1, 2, 2, "porți"),
  row("gate-hype", "Acces Hype Play", "Hype Play", "entry", "poarta", 2, 4, 1, 2, 2, "porți"),
  row("gate-parc", "Acces Parc de Distracții", "Parc de Distracții", "entry", "poarta", 2, 5, 1, 2, 2, "porți"),
  row("gate-theatre", "Acces Space Theatre", "Nibiru Space Theatre", "entry", "poarta", 1, 4, 1, 2, 1, "porți"),

  row("wc-arena", "Toalete NIBIRU Arena", "NIBIRU Arena", "utilities", "toalete", 40, 2, 2, 4, 3, "grupuri"),
  row("wc-central", "Toalete Central Stage", "NIBIRU Central Stage", "utilities", "toalete", 22, 2, 2, 3, 2, "grupuri"),
  row("incarcare-piateta", "Încărcare Piațeta Nibiru", "Piațeta Nibiru", "utilities", "incarcare", 16, 2, 4, 8, 1, "puncte"),
  row("cashless-nord", "Cashless Acces Nord", "Acces Rapid Nord", "utilities", "cashless", 15, 2.5, 2, 4, 3, "ghișee"),
  row("garderoba-sud", "Garderobă Acces Sud", "Acces Rapid Sud", "utilities", "garderoba", 15, 3, 2, 4, 3, "ferestre"),
  row("wc-food-nord", "Toalete Food Corner Nord", "Food Corner Nord", "utilities", "toalete", 8, 2, 2, 3, 2, "grupuri"),
  row("prim-ajutor-arena", "Prim Ajutor NIBIRU Arena", "NIBIRU Arena", "utilities", "prim-ajutor", 6, 2, 1, 2, 4, "corturi"),
  row("wc-food-central", "Toalete Food Corner Central", "Food Corner Central", "utilities", "toalete", 8, 4, 3, 4, 4, "grupuri"),
  row("wc-piateta", "Toalete Piațeta Nibiru", "Piațeta Nibiru", "utilities", "toalete", 5, 2, 2, 3, 2, "grupuri"),
  row("apa-arena", "Apă NIBIRU Arena", "NIBIRU Arena", "utilities", "apa", 5, 2.5, 2, 4, 1, "dozatoare"),
  row("wc-fool", "Toalete The Fool", "The Fool Stand-up Comedy", "utilities", "toalete", 3, 2, 2, 3, 2, "grupuri"),
  row("apa-central", "Apă Central Stage", "NIBIRU Central Stage", "utilities", "apa", 4, 4, 2, 3, 1, "dozatoare"),
  row("incarcare-est", "Încărcare Food Corner Est", "Food Corner Est", "utilities", "incarcare", 2, 4, 3, 6, 1, "puncte"),
  row("wc-berarie", "Toalete Berăria Nibiru", "Berăria Nibiru", "utilities", "toalete", 3, 4, 3, 4, 4, "grupuri"),
  row("apa-berarie", "Apă Berăria Nibiru", "Berăria Nibiru", "utilities", "apa", 1, 4, 2, 4, 1, "dozatoare"),
];

export type CatalogPoint = FestivalPoint & { seedHeadCount: number };

function project(eastMeters: number, northMeters: number): { latitude: number; longitude: number } {
  const latitude = SITE_ORIGIN.latitude + northMeters / METERS_PER_DEGREE_LAT;
  const longitude =
    SITE_ORIGIN.longitude +
    eastMeters / (METERS_PER_DEGREE_LAT * Math.cos((SITE_ORIGIN.latitude * Math.PI) / 180));
  return {
    latitude: Math.round(latitude * 1e6) / 1e6,
    longitude: Math.round(longitude * 1e6) / 1e6,
  };
}

function round1(value: number): number {
  return Math.round((value + Number.EPSILON) * 10) / 10;
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function roiFor(index: number): number[][] {
  const shift = (index % 5) * 0.01;
  return [
    [round2(0.08 + shift), round2(0.18 + shift)],
    [round2(0.9 - shift), round2(0.16 + shift)],
    [round2(0.92 - shift), round2(0.9 - shift)],
    [round2(0.1 + shift), round2(0.93 - shift)],
  ];
}

function buildCatalog(): CatalogPoint[] {
  const slots = new Map<string, number>();
  return ROWS.map((entry) => {
    const layout = ZONE_LAYOUT[entry.zone];
    if (!layout) throw new Error(`No site layout for zone ${entry.zone}`);
    const slot = slots.get(entry.zone) ?? 0;
    slots.set(entry.zone, slot + 1);
    const east = layout.east + (slot % 3) * 16;
    const north = layout.north + Math.floor(slot / 3) * 14;
    const position = project(east, north);
    return {
      id: entry.id,
      name: entry.name,
      category: entry.category,
      subcategory: entry.subcategory,
      zone: entry.zone,
      walkZone: layout.walkZone,
      latitude: position.latitude,
      longitude: position.longitude,
      serviceRatePerMin: entry.rate,
      openLanes: entry.open,
      maxLanes: entry.max,
      staffCount: entry.staff,
      capacityUnit: entry.unit,
      waitWarningMin: 12,
      waitCriticalMin: 20,
      seedHeadCount: entry.queue,
    };
  });
}

export const CATALOG_POINTS: CatalogPoint[] = buildCatalog();

export const FESTIVAL_POINTS: FestivalPoint[] = CATALOG_POINTS.map((point) => {
  const { seedHeadCount, ...rest } = point;
  void seedHeadCount;
  return rest;
});

const counts = FESTIVAL_POINTS.reduce(
  (acc, point) => {
    acc[point.category] += 1;
    return acc;
  },
  { food: 0, bar: 0, entry: 0, utilities: 0 },
);

if (FESTIVAL_POINTS.length !== 60 || Object.values(counts).some((count) => count !== 15)) {
  throw new Error(`NIBIRU catalog must be 15 points in each category, got ${JSON.stringify(counts)}`);
}

export type SeedDataset = {
  points: FestivalPoint[];
  cameras: CameraNode[];
  snapshots: QueueSnapshot[];
  batches: CashlessTransactionBatch[];
};

export function buildSeedDataset(): SeedDataset {
  const cameras: CameraNode[] = CATALOG_POINTS.map((point, index) => {
    const cameraId = `cam-${point.id}`;
    return {
      id: deterministicUuid(`camera:${cameraId}`),
      cameraId,
      pointId: point.id,
      snapshotIntervalSec: 15 + (index % 16),
      roiPolygon: roiFor(index),
      status: "online",
      lastSeenAt: SEED_CLOCK,
    };
  });

  const snapshots: QueueSnapshot[] = CATALOG_POINTS.map((point) => ({
    id: deterministicUuid(`snapshot:${point.id}`),
    cameraId: `cam-${point.id}`,
    pointId: point.id,
    capturedAt: SEED_CLOCK,
    headCount: point.seedHeadCount,
    densityScore: round2(Math.min(1, point.seedHeadCount / 50)),
    confidence: 0.9,
    estimatedWaitMin: round1(point.seedHeadCount / point.serviceRatePerMin),
    estimationSource: "service_rate_day1",
    effectiveServiceRatePerMin: point.serviceRatePerMin,
    ingestedAt: SEED_CLOCK,
  }));

  const batches: CashlessTransactionBatch[] = [
    {
      id: deterministicUuid("cashless:food-kfc"),
      sourceSystem: ORGANIZER_CASHLESS_SYSTEM,
      pointId: "food-kfc",
      windowStart: new Date(SEED_CLOCK.getTime() - 15 * 60_000),
      windowEnd: SEED_CLOCK,
      transactionCount: 100,
      servedCount: 90,
      grossAmountRon: 4140,
      derivedServiceRatePerMin: 6,
      externalBatchId: "seed:food-kfc",
      receivedAt: SEED_CLOCK,
    },
  ];

  return { points: FESTIVAL_POINTS, cameras, snapshots, batches };
}
