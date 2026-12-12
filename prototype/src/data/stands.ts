import type { Baseline, CameraMeta, Category, Product, Stand } from "../types";

type CameraSeed = Omit<CameraMeta, "updatedAt" | "standName" | "online">;

type StandSeed = {
  id: string;
  name: string;
  zone: string;
  category: Category;
  blurb: string;
  item: string;
  priceRon: number;
  avgTicketRon: number;
  x: number;
  y: number;
  baseline: Baseline;
  products: Product[];
  camera: CameraSeed;
};

const SEEDS: StandSeed[] = [
  {
    id: "poarta-nord",
    name: "Poarta Nord",
    zone: "Intrare",
    category: "intrari",
    blurb: "Scanare principală, spre Main Stage.",
    item: "",
    priceRon: 0,
    avgTicketRon: 0,
    x: 14,
    y: 93,
    baseline: {
      queueCount: 46,
      serviceRatePerMin: 4.2,
      ordersPlaced15: 240,
      ordersPicked15: 198,
      cameraServed15: 192,
      capacity15: 220,
    },
    products: [],
    camera: {
      cameraId: "cam-intrare-nord",
      cameraAngle: "nivel ochi",
      rawDetectorCount: 38,
      calibrationFactor: 1.2,
      status: "yellow",
      confidenceNote: "flux live simulat",
      detector: "demo",
    },
  },
  {
    id: "poarta-plaja",
    name: "Poarta Plajă",
    zone: "Intrare plajă",
    category: "intrari",
    blurb: "Acces de pe faleză, flux scurt.",
    item: "",
    priceRon: 0,
    avgTicketRon: 0,
    x: 32,
    y: 30,
    baseline: {
      queueCount: 8,
      serviceRatePerMin: 5.4,
      ordersPlaced15: 70,
      ordersPicked15: 68,
      cameraServed15: 67,
      capacity15: 180,
    },
    products: [],
    camera: {
      cameraId: "cam-intrare-plaja",
      cameraAngle: "frontal",
      rawDetectorCount: 7,
      calibrationFactor: 1.1,
      status: "green",
      confidenceNote: "flux live simulat",
      detector: "demo",
    },
  },
  {
    id: "nebula-grill",
    name: "Nebula Grill",
    zone: "Food Court Nord",
    category: "mancare",
    blurb: "Burgeri și felii. Fereastra nu ține pasul cu coada.",
    item: "Burger clasic",
    priceRon: 48,
    avgTicketRon: 42,
    x: 32,
    y: 53,
    baseline: {
      queueCount: 28,
      serviceRatePerMin: 1.55,
      ordersPlaced15: 98,
      ordersPicked15: 70,
      cameraServed15: 94,
      capacity15: 78,
    },
    products: [
      { id: "burger-clasic", name: "Burger clasic", priceRon: 48, unitsSold: 310, units15: 44, baseline15: 44 },
      { id: "pizza-slice", name: "Pizza slice", priceRon: 28, unitsSold: 140, units15: 18, baseline15: 18 },
    ],
    camera: {
      cameraId: "cam-food-nord",
      cameraAngle: "frontal",
      rawDetectorCount: 21,
      calibrationFactor: 1.35,
      status: "red",
      confidenceNote: "flux live simulat",
      detector: "demo",
    },
  },
  {
    id: "rock-tacos",
    name: "Rock Tacos",
    zone: "Food Court Sud",
    category: "mancare",
    blurb: "Taco bar, ritm stabil la ora asta.",
    item: "Tacos",
    priceRon: 32,
    avgTicketRon: 32,
    x: 82,
    y: 58,
    baseline: {
      queueCount: 12,
      serviceRatePerMin: 1.9,
      ordersPlaced15: 52,
      ordersPicked15: 48,
      cameraServed15: 50,
      capacity15: 72,
    },
    products: [{ id: "tacos", name: "Tacos", priceRon: 32, unitsSold: 260, units15: 52, baseline15: 52 }],
    camera: {
      cameraId: "cam-food-sud",
      cameraAngle: "frontal",
      rawDetectorCount: 10,
      calibrationFactor: 1.2,
      status: "yellow",
      confidenceNote: "flux live simulat",
      detector: "demo",
    },
  },
  {
    id: "beach-bar",
    name: "Beach Bar",
    zone: "Faleză",
    category: "baruri",
    blurb: "Bar pe plajă, mult sub capacitate.",
    item: "Cocktail NIBIRU",
    priceRon: 42,
    avgTicketRon: 36,
    x: 84,
    y: 30,
    baseline: {
      queueCount: 3,
      serviceRatePerMin: 2.5,
      ordersPlaced15: 18,
      ordersPicked15: 18,
      cameraServed15: 17,
      capacity15: 88,
    },
    products: [
      { id: "cocktail-nibiru", name: "Cocktail NIBIRU", priceRon: 42, unitsSold: 70, units15: 9, baseline15: 9 },
      { id: "apa-plata", name: "Apă plată", priceRon: 10, unitsSold: 40, units15: 6, baseline15: 6 },
    ],
    camera: {
      cameraId: "cam-beach-bar",
      cameraAngle: "frontal",
      rawDetectorCount: 3,
      calibrationFactor: 1.05,
      status: "green",
      confidenceNote: "flux live simulat",
      detector: "demo",
    },
  },
  {
    id: "main-stage-bar",
    name: "Main Stage Bar",
    zone: "Main Stage",
    category: "baruri",
    blurb: "Barul scenei. Coadă lungă și gap la POS.",
    item: "Bere draft",
    priceRon: 18,
    avgTicketRon: 22,
    x: 64,
    y: 84,
    baseline: {
      queueCount: 34,
      serviceRatePerMin: 2,
      ordersPlaced15: 124,
      ordersPicked15: 90,
      cameraServed15: 116,
      capacity15: 100,
    },
    products: [
      { id: "bere-draft", name: "Bere draft", priceRon: 18, unitsSold: 640, units15: 96, baseline15: 96 },
      { id: "cocktail-nibiru", name: "Cocktail NIBIRU", priceRon: 42, unitsSold: 180, units15: 28, baseline15: 28 },
    ],
    camera: {
      cameraId: "cam-main-stage",
      cameraAngle: "de sus",
      rawDetectorCount: 24,
      calibrationFactor: 1.4,
      status: "red",
      confidenceNote: "flux live simulat",
      detector: "demo",
    },
  },
  {
    id: "garden-bar",
    name: "Garden Bar",
    zone: "Promenadă",
    category: "baruri",
    blurb: "Răcoare și loc liber lângă alee.",
    item: "Bere draft",
    priceRon: 18,
    avgTicketRon: 16,
    x: 16,
    y: 76,
    baseline: {
      queueCount: 4,
      serviceRatePerMin: 2.2,
      ordersPlaced15: 16,
      ordersPicked15: 15,
      cameraServed15: 15,
      capacity15: 70,
    },
    products: [
      { id: "apa-plata", name: "Apă plată", priceRon: 10, unitsSold: 48, units15: 7, baseline15: 7 },
      { id: "bere-draft", name: "Bere draft", priceRon: 18, unitsSold: 36, units15: 4, baseline15: 4 },
    ],
    camera: {
      cameraId: "cam-garden",
      cameraAngle: "frontal",
      rawDetectorCount: 4,
      calibrationFactor: 1.08,
      status: "green",
      confidenceNote: "flux live simulat",
      detector: "demo",
    },
  },
  {
    id: "cashless-plaza",
    name: "Cashless Plaza",
    zone: "Piața centrală",
    category: "cashless",
    blurb: "Top-up brățară. Ușor încărcat, fără ruptură mare.",
    item: "Top-up brățară",
    priceRon: 100,
    avgTicketRon: 80,
    x: 54,
    y: 66,
    baseline: {
      queueCount: 16,
      serviceRatePerMin: 2.3,
      ordersPlaced15: 132,
      ordersPicked15: 121,
      cameraServed15: 124,
      capacity15: 150,
    },
    products: [],
    camera: {
      cameraId: "cam-cashless",
      cameraAngle: "de sus",
      rawDetectorCount: 13,
      calibrationFactor: 1.25,
      status: "yellow",
      confidenceNote: "flux live simulat",
      detector: "demo",
    },
  },
];

export const STAND_IDS = SEEDS.map((stand) => stand.id);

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
  return SEEDS.map((seed) => ({
    id: seed.id,
    name: seed.name,
    zone: seed.zone,
    category: seed.category,
    blurb: seed.blurb,
    item: seed.item,
    priceRon: seed.priceRon,
    avgTicketRon: seed.avgTicketRon,
    x: seed.x,
    y: seed.y,
    baseline: seed.baseline,
    live: {
      ...seed.baseline,
      shiftedIn: 0,
      products: seed.products.map((product) => ({ ...product })),
      camera: {
        ...seed.camera,
        standName: seed.name,
        online: true,
        updatedAt: now,
      },
    },
  }));
}
