import { CORRIDORS } from "../data/operations";
import type { CameraStatus, Category, Product, Stand } from "../types";

export const CATEGORY_LABEL: Record<Category, string> = {
  mancare: "Mâncare",
  baruri: "Baruri",
  cashless: "Cashless",
  intrari: "Intrări",
  toalete: "Toalete",
  apa: "Apă",
  garderoba: "Garderobă",
};

export const OPS_STATUS_LABEL: Record<CameraStatus, string> = {
  green: "Verde",
  yellow: "Galben",
  red: "Roșu",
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

export function flowLabel(category: Category): string {
  if (category === "intrari") return "Scanări sosite vs. trecute";
  if (category === "cashless") return "Top-up-uri date vs. preluate";
  if (category === "toalete" || category === "apa" || category === "garderoba") return "Persoane sosite vs. servite";
  return "Comenzi date vs. preluate";
}

export type QueueFamily = "comercial" | "intrari" | "toalete" | "utilitati";

export function queueFamily(stand: Stand): QueueFamily {
  if (stand.category === "mancare" || stand.category === "baruri") return "comercial";
  if (stand.category === "intrari") return "intrari";
  if (stand.category === "toalete") return "toalete";
  return "utilitati";
}

export function isOperational(stand: Stand): boolean {
  return queueFamily(stand) !== "comercial";
}

export function queuePill(stand: Stand): string {
  if (stand.category === "mancare") return "Food";
  if (stand.category === "baruri") return "Bar";
  if (stand.category === "intrari") return "Intrări";
  return "Utilități";
}

export type DetailPane = "intrari" | "food" | "bar" | "utilitati";

export function detailPane(stand: Stand): DetailPane {
  if (stand.category === "intrari") return "intrari";
  if (stand.category === "mancare") return "food";
  if (stand.category === "baruri") return "bar";
  return "utilitati";
}

export function matchesQueueFilter(stand: Stand, filter: "toate" | QueueFamily): boolean {
  if (filter === "toate") return true;
  return queueFamily(stand) === filter;
}

export type Totals = {
  people: number;
  avgWait: number;
  placed: number;
  picked: number;
  balkPeoplePerHour: number;
  balkRonPerHour: number;
  revenue: number;
};

export function totals(stands: Stand[]): Totals {
  const people = stands.reduce((sum, stand) => sum + stand.live.queueCount, 0);
  const avgWait = stands.length
    ? stands.reduce((sum, stand) => sum + displayedWait(stand), 0) / stands.length
    : 0;
  const vendors = stands.filter(isSeller);
  const placed = vendors.reduce((sum, stand) => sum + stand.live.ordersPlaced15, 0);
  const picked = vendors.reduce((sum, stand) => sum + stand.live.ordersPicked15, 0);
  const balk = vendors.map(balking);
  const balkPeoplePerHour = balk.reduce((sum, row) => sum + row.peoplePerHour, 0);
  const balkRonPerHour = balk.reduce((sum, row) => sum + row.lostRonPerHour, 0);
  const revenue = vendors.reduce((sum, stand) => sum + standRevenue(stand), 0);
  return { people, avgWait, placed, picked, balkPeoplePerHour, balkRonPerHour, revenue };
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

export function isSeller(stand: Stand): boolean {
  return stand.category === "mancare" || stand.category === "baruri";
}

export function ordersPerMin(stand: Stand): number {
  return stand.live.ordersPicked15 / 15;
}

export function serviceSeconds(stand: Stand): number {
  if (!(stand.live.serviceRatePerMin > 0)) return 0;
  return 60 / stand.live.serviceRatePerMin;
}

export function queuePressure(stand: Stand): number {
  return stand.live.queueCount * displayedWait(stand);
}

export function productRevenue(product: Product, field: "units15" | "unitsSold"): number {
  return product[field] * product.priceRon;
}

export function standRevenue15(stand: Stand): number {
  if (stand.live.products.length === 0) return stand.live.ordersPicked15 * stand.avgTicketRon;
  return stand.live.products.reduce((sum, product) => sum + productRevenue(product, "units15"), 0);
}

export function standRevenueToday(stand: Stand): number {
  return stand.live.products.reduce((sum, product) => sum + productRevenue(product, "unitsSold"), 0);
}

/** Commercial takings only. Entrances, toilets, water, wardrobe, and top-up add nothing. */
export function standRevenue(stand: Stand): number {
  if (!isSeller(stand)) return 0;
  if (stand.live.products.length > 0) return standRevenueToday(stand);
  return stand.live.ordersPicked15 * stand.avgTicketRon;
}

export function opsAverages(stands: Stand[]): Record<"intrari" | "toalete" | "utilitati", number> {
  const avg = (family: "intrari" | "toalete" | "utilitati") => {
    const rows = stands.filter((stand) => queueFamily(stand) === family);
    if (rows.length === 0) return 0;
    return rows.reduce((sum, stand) => sum + displayedWait(stand), 0) / rows.length;
  };
  return { intrari: avg("intrari"), toalete: avg("toalete"), utilitati: avg("utilitati") };
}

export function opsAction(stand: Stand, stands: Stand[]): string {
  const wait = displayedWait(stand);
  const foodCourt = stands.find((item) => item.id === "toalete-food-court");
  if (stand.id === "toalete-main-stage" && foodCourt && wait >= 8) {
    return `Redirecționează spre Toalete Food Court — ${formatMin(displayedWait(foodCourt))}`;
  }
  if ((stand.id === "intrare-sud" || stand.id === "poarta-nord") && wait >= 8) {
    return "Deschide 2 porți suplimentare";
  }
  if (stand.id === "acces-vip") return "Ține o bandă liberă pentru presă";
  if (stand.category === "cashless" && wait >= 6) return "Deschide un ghișeu suplimentar";
  if (stand.category === "apa") return "Verifică dozatoarele și recipientele";
  if (stand.category === "garderoba" && wait >= 8) return "Deschide fereastra de predare 3";
  if (stand.category === "toalete" && wait < 6) return "Ține grupul deschis, fluxul e scurt";
  if (wait >= 12) return "Mută oameni spre locația mai liberă din aceeași zonă";
  return "Ritm ok, ține supravegherea";
}

export type ProductRollup = {
  name: string;
  unitsSold: number;
  units15: number;
  revenue15: number;
  revenueToday: number;
  stands: { id: string; name: string; units15: number; unitsSold: number }[];
};

export function balking(stand: Stand): { peoplePerHour: number; lostRonPerHour: number } {
  const wait = displayedWait(stand);
  if (wait < 10 || !(stand.live.serviceRatePerMin > 0)) {
    return { peoplePerHour: 0, lostRonPerHour: 0 };
  }
  const probability = Math.min(0.55, (wait - 8) / 20);
  const peoplePerHour = stand.live.serviceRatePerMin * 60 * probability;
  return { peoplePerHour, lostRonPerHour: peoplePerHour * stand.avgTicketRon };
}

export type ServiceDiagnosis = "demand" | "slow" | "steady";

export function serviceDiagnosis(stand: Stand): { seconds: number; diagnosis: ServiceDiagnosis; label: string } {
  const seconds = serviceSeconds(stand);
  const hot = stand.live.queueCount >= 20 || displayedWait(stand) >= 12;
  const slow = seconds >= 34;
  if (isSeller(stand) && slow) {
    return { seconds, diagnosis: "slow", label: "Servire lentă · verificare echipă" };
  }
  if (isSeller(stand) && hot) {
    return { seconds, diagnosis: "demand", label: "Cerere mare · +1 POS recomandat" };
  }
  return { seconds, diagnosis: "steady", label: "Ritm stabil" };
}

export function corridorAlert(stand: Stand): string | null {
  const corridor = CORRIDORS[stand.id];
  if (!corridor || stand.live.queueCount < 24) return null;
  return corridor;
}

export function sensorStatus(stands: Stand[]): { online: number; total: number; offline: Stand[]; pos: string } {
  const total = stands.length;
  const offline = stands.filter((stand) => stand.live.camera.online === false);
  const online = total - offline.length;
  return {
    online,
    total,
    offline,
    pos: offline.length === 0 ? "POS sincronizat" : "POS parțial",
  };
}

export function rollupProducts(stands: Stand[]): ProductRollup[] {
  const byName = new Map<string, ProductRollup>();
  for (const stand of stands.filter(isSeller)) {
    for (const product of stand.live.products) {
      const current = byName.get(product.name) ?? {
        name: product.name,
        unitsSold: 0,
        units15: 0,
        revenue15: 0,
        revenueToday: 0,
        stands: [],
      };
      current.unitsSold += product.unitsSold;
      current.units15 += product.units15;
      current.revenue15 += productRevenue(product, "units15");
      current.revenueToday += productRevenue(product, "unitsSold");
      current.stands.push({
        id: stand.id,
        name: stand.name,
        units15: product.units15,
        unitsSold: product.unitsSold,
      });
      byName.set(product.name, current);
    }
  }
  return [...byName.values()].sort((a, b) => b.units15 - a.units15 || b.revenue15 - a.revenue15);
}
