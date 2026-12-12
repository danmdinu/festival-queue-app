import type { CameraStatus, Category, Promo, Stand } from "../types";

export const CATEGORY_LABEL: Record<Category, string> = {
  mancare: "Mâncare",
  baruri: "Baruri",
  cashless: "Cashless",
  intrari: "Intrări",
};

export const STATUS_LABEL: Record<CameraStatus, string> = {
  green: "Liber",
  yellow: "Moderat",
  red: "Aglomerat",
};

export const STATUS_COLOR: Record<CameraStatus, string> = {
  green: "#74ca3b",
  yellow: "#ddbb63",
  red: "#ff6a6a",
};

export function computedWait(stand: Stand): number {
  const lambda = stand.live.serviceRatePerMin;
  if (!(lambda > 0)) return 0;
  return stand.live.queueCount / lambda;
}

export function displayedWait(stand: Stand): number {
  const reported = stand.live.camera.reportedWait;
  if (reported != null && Number.isFinite(reported)) return reported;
  return computedWait(stand);
}

export function statusFromWait(waitMinutes: number): CameraStatus {
  if (waitMinutes < 5) return "green";
  if (waitMinutes < 12) return "yellow";
  return "red";
}

export function statusOf(stand: Stand): CameraStatus {
  return stand.live.camera.status;
}

export function loadPct(stand: Stand): number {
  return Math.round((stand.live.ordersPlaced15 / Math.max(1, stand.live.capacity15)) * 100);
}

export function posGap(stand: Stand): { diff: number; ratio: number; alert: boolean } {
  const diff = stand.live.cameraServed15 - stand.live.ordersPicked15;
  const ratio = Math.abs(diff) / Math.max(1, stand.live.ordersPicked15);
  return { diff, ratio, alert: ratio >= 0.15 && Math.abs(diff) >= 6 };
}

export function isOverloaded(stand: Stand): boolean {
  return loadPct(stand) >= 90 || statusOf(stand) === "red";
}

export function promoEligible(stand: Stand): boolean {
  if (stand.category === "intrari") return false;
  const wait = stand.baseline.queueCount / Math.max(0.2, stand.baseline.serviceRatePerMin);
  const load = stand.baseline.ordersPlaced15 / Math.max(1, stand.baseline.capacity15);
  return wait < 8 && load < 0.55;
}

export function flowLabel(category: Category): string {
  if (category === "intrari") return "Scanări sosite vs. trecute";
  if (category === "cashless") return "Top-up-uri date vs. preluate";
  return "Comenzi date vs. preluate";
}

export function standRiskRon(stand: Stand): number {
  const wait = displayedWait(stand);
  const gap = posGap(stand);
  let risk = 0;
  if (gap.alert && stand.avgTicketRon > 0) {
    const weight = gap.diff > 0 ? 0.62 : 0.25;
    risk += Math.abs(gap.diff) * stand.avgTicketRon * weight;
  }
  if (wait >= 12 && stand.avgTicketRon > 0 && stand.category !== "intrari") {
    risk += stand.live.queueCount * 0.18 * stand.avgTicketRon * 0.7;
  }
  if (wait >= 12 && stand.category === "intrari") {
    risk += stand.live.queueCount * 0.05 * 45;
  }
  return risk;
}

export function standProtectedRon(stand: Stand, promo: Promo | undefined): number {
  if (!promo?.active || stand.live.shiftedIn <= 0 || stand.avgTicketRon <= 0) return 0;
  return stand.live.shiftedIn * stand.avgTicketRon * (1 - promo.discount / 100);
}

export type Totals = {
  people: number;
  avgWait: number;
  placed: number;
  picked: number;
  risk: number;
  protected: number;
};

export function totals(stands: Stand[], promos: Record<string, Promo>): Totals {
  const people = stands.reduce((sum, stand) => sum + stand.live.queueCount, 0);
  const avgWait = stands.length
    ? stands.reduce((sum, stand) => sum + displayedWait(stand), 0) / stands.length
    : 0;
  const vendors = stands.filter((stand) => stand.category === "mancare" || stand.category === "baruri");
  const placed = vendors.reduce((sum, stand) => sum + stand.live.ordersPlaced15, 0);
  const picked = vendors.reduce((sum, stand) => sum + stand.live.ordersPicked15, 0);
  const risk = stands.reduce((sum, stand) => sum + standRiskRon(stand), 0);
  const protectedRon = stands.reduce((sum, stand) => sum + standProtectedRon(stand, promos[stand.id]), 0);
  return { people, avgWait, placed, picked, risk, protected: protectedRon };
}

export function formatNum(value: number, max = 1): string {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("ro-RO", { maximumFractionDigits: max }).format(value);
}

export function formatMin(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return `${new Intl.NumberFormat("ro-RO", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value)} min`;
}

export function formatRon(value: number, digits = 0): string {
  if (!Number.isFinite(value)) return "—";
  return `${new Intl.NumberFormat("ro-RO", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value)} RON`;
}

export function norm(value: string): string {
  return value.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
}
