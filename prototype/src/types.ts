export type Category = "mancare" | "baruri" | "cashless" | "intrari" | "toalete" | "apa" | "garderoba";

/** The four categories every point belongs to. Toilets are never their own category. */
export type Family = "food" | "bar" | "intrari" | "utilitati";

export type Subcategory =
  | "stand"
  | "poarta"
  | "toalete"
  | "apa"
  | "incarcare"
  | "prim-ajutor"
  | "cashless"
  | "garderoba";

export type CameraStatus = "green" | "yellow" | "red";

export type Baseline = {
  queueCount: number;
  serviceRatePerMin: number;
  ordersPlaced15: number;
  ordersPicked15: number;
  cameraServed15: number;
  capacity15: number;
};

export type Product = {
  id: string;
  name: string;
  priceRon: number;
  unitsSold: number;
  units15: number;
  baseline15: number;
};

export type CameraMeta = {
  cameraId: string;
  cameraAngle: string;
  rawDetectorCount: number;
  calibrationFactor: number;
  status: CameraStatus;
  confidenceNote: string;
  detector: string;
  standName: string;
  online: boolean;
  updatedAt: string;
};

export type LiveMetrics = Baseline & {
  shiftedIn: number;
  products: Product[];
  camera: CameraMeta;
};

export type PointCapacity = {
  open: number;
  max: number;
  staff: number;
  recommended: number;
  unit: string;
};

export type Stand = {
  id: string;
  name: string;
  zone: string;
  category: Category;
  family: Family;
  subcategory: Subcategory;
  blurb: string;
  item: string;
  priceRon: number;
  avgTicketRon: number;
  x: number;
  y: number;
  baseline: Baseline;
  live: LiveMetrics;
  capacity: PointCapacity;
};

export type AppState = {
  stands: Stand[];
  liveSim: boolean;
  waitTrail: Record<string, number[]>;
  appliedActionIds: string[];
  cameraStandId: string | null;
  showStartedAt: number;
  updatedAt: string;
};
