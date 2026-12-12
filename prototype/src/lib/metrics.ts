import { CORRIDORS } from "../data/operations";
import type { CameraStatus, Category, Family, Product, Stand } from "../types";

export const FAMILIES: Family[] = ["food", "bar", "intrari", "utilitati"];

export const FAMILY_LABEL: Record<Family, string> = {
  food: "Food",
  bar: "Bar",
  intrari: "Intrări",
  utilitati: "Utilități",
};

export const SUBCATEGORY_LABEL: Record<Stand["subcategory"], string> = {
  stand: "Stand",
  poarta: "Poartă",
  toalete: "Toalete",
  apa: "Apă",
  incarcare: "Încărcare",
  "prim-ajutor": "Prim ajutor",
  cashless: "Cashless",
  garderoba: "Garderobă",
};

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

export type QueueFamily = Family;

export function queueFamily(stand: Stand): QueueFamily {
  return stand.family;
}

export function isOperational(stand: Stand): boolean {
  return stand.family === "intrari" || stand.family === "utilitati";
}

export function queuePill(stand: Stand): string {
  return FAMILY_LABEL[stand.family];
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
  return stand.family === "food" || stand.family === "bar";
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

export function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function opsAverages(stands: Stand[]): Record<Family, number> {
  const avg = (family: Family) => mean(stands.filter((stand) => stand.family === family).map(displayedWait));
  return { food: avg("food"), bar: avg("bar"), intrari: avg("intrari"), utilitati: avg("utilitati") };
}

export function crowdDensity(stand: Stand): number {
  return stand.live.queueCount / Math.max(1, stand.capacity.open);
}

export type Severity = "critic" | "atentie" | "monitorizat";

export function severityOf(stand: Stand): Severity | null {
  const wait = displayedWait(stand);
  const density = crowdDensity(stand);
  if (wait >= 12 || density >= 10) return "critic";
  if (wait >= 6 || density >= 6) return "atentie";
  if (wait >= 3 || density >= 3) return "monitorizat";
  return null;
}

export type FamilySnapshot = {
  count: number;
  avg: number;
  max: number;
  open: number;
  maxUnits: number;
  staff: number;
};

export function familySnapshot(stands: Stand[], family: Family): FamilySnapshot {
  const rows = stands.filter((stand) => stand.family === family);
  const waits = rows.map(displayedWait);
  return {
    count: rows.length,
    avg: mean(waits),
    max: waits.length ? Math.max(...waits) : 0,
    open: rows.reduce((sum, stand) => sum + stand.capacity.open, 0),
    maxUnits: rows.reduce((sum, stand) => sum + stand.capacity.max, 0),
    staff: rows.reduce((sum, stand) => sum + stand.capacity.staff, 0),
  };
}

export type AlertRow = { stand: Stand; severity: Severity; wait: number; density: number };

export function securityAlerts(stands: Stand[]): {
  rows: AlertRow[];
  critic: number;
  atentie: number;
  monitorizat: number;
  active: number;
} {
  const rank: Record<Severity, number> = { critic: 0, atentie: 1, monitorizat: 2 };
  const rows = stands
    .map((stand) => {
      const severity = severityOf(stand);
      if (!severity) return null;
      return { stand, severity, wait: displayedWait(stand), density: crowdDensity(stand) };
    })
    .filter((row): row is AlertRow => row !== null)
    .sort((a, b) => rank[a.severity] - rank[b.severity] || b.wait - a.wait);
  const critic = rows.filter((row) => row.severity === "critic").length;
  const atentie = rows.filter((row) => row.severity === "atentie").length;
  const monitorizat = rows.filter((row) => row.severity === "monitorizat").length;
  return { rows, critic, atentie, monitorizat, active: critic + atentie };
}

export type DashboardKpis = {
  people: number;
  generalAvgWait: number;
  families: Record<Family, FamilySnapshot>;
  totalRevenue: number;
  foodRevenue: number;
  barRevenue: number;
  estimatedLoss: number;
  foodLoss: number;
  barLoss: number;
  balkPeoplePerHour: number;
  ordersPlaced: number;
  ordersFulfilled: number;
  inProgress: number;
  completion: number;
  foodOrders: { placed: number; picked: number };
  barOrders: { placed: number; picked: number };
  alerts: ReturnType<typeof securityAlerts>;
};

function orderPair(stands: Stand[]): { placed: number; picked: number } {
  return {
    placed: stands.reduce((sum, stand) => sum + stand.live.ordersPlaced15, 0),
    picked: stands.reduce((sum, stand) => sum + stand.live.ordersPicked15, 0),
  };
}

export function dashboardKpis(stands: Stand[]): DashboardKpis {
  const food = stands.filter((stand) => stand.family === "food");
  const bars = stands.filter((stand) => stand.family === "bar");
  const sellers = [...food, ...bars];
  const sumRevenue = (rows: Stand[]) => rows.reduce((sum, stand) => sum + standRevenue(stand), 0);
  const sumLoss = (rows: Stand[]) => rows.reduce((sum, stand) => sum + balking(stand).lostRonPerHour, 0);
  const foodOrders = orderPair(food);
  const barOrders = orderPair(bars);
  const ordersPlaced = foodOrders.placed + barOrders.placed;
  const ordersFulfilled = foodOrders.picked + barOrders.picked;
  return {
    people: stands.reduce((sum, stand) => sum + stand.live.queueCount, 0),
    generalAvgWait: mean(stands.map(displayedWait)),
    families: {
      food: familySnapshot(stands, "food"),
      bar: familySnapshot(stands, "bar"),
      intrari: familySnapshot(stands, "intrari"),
      utilitati: familySnapshot(stands, "utilitati"),
    },
    totalRevenue: sumRevenue(sellers),
    foodRevenue: sumRevenue(food),
    barRevenue: sumRevenue(bars),
    estimatedLoss: sumLoss(sellers),
    foodLoss: sumLoss(food),
    barLoss: sumLoss(bars),
    balkPeoplePerHour: sellers.reduce((sum, stand) => sum + balking(stand).peoplePerHour, 0),
    ordersPlaced,
    ordersFulfilled,
    inProgress: ordersPlaced - ordersFulfilled,
    completion: ordersPlaced === 0 ? 0 : ordersFulfilled / ordersPlaced,
    foodOrders,
    barOrders,
    alerts: securityAlerts(stands),
  };
}

export function rankLists(stands: Stand[], family: Family | "toate", limit = 10): { busy: Stand[]; free: Stand[]; total: number } {
  const rows = stands.filter((stand) => family === "toate" || stand.family === family);
  const byWait = (a: Stand, b: Stand) => displayedWait(b) - displayedWait(a) || b.live.queueCount - a.live.queueCount || a.name.localeCompare(b.name, "ro");
  const busy = [...rows].sort(byWait);
  const free = [...rows].sort((a, b) => -byWait(a, b));
  return { busy: busy.slice(0, limit), free: free.slice(0, limit), total: rows.length };
}

export function waitTrend(stands: Stand[], trail: Record<string, number[]>): number {
  let last = 0;
  let prev = 0;
  let count = 0;
  for (const stand of stands) {
    const series = trail[stand.id];
    if (!series || series.length < 2) continue;
    last += series[series.length - 1];
    prev += series[series.length - 2];
    count += 1;
  }
  if (count === 0) return 0;
  return last / count - prev / count;
}

export function securityProtocol(stand: Stand, stands: Stand[]): string {
  const wait = displayedWait(stand);
  if (stand.subcategory === "toalete") {
    const calmer = stands
      .filter((item) => item.subcategory === "toalete" && item.id !== stand.id)
      .sort((a, b) => displayedWait(a) - displayedWait(b))[0];
    if (calmer && displayedWait(calmer) + 1 < wait) {
      return `Redirecționează spre ${calmer.name} — ${formatMin(displayedWait(calmer))}`;
    }
    return "Ține grupul deschis și cheamă curățenia";
  }
  if (stand.family === "intrari" && wait >= 8) return "Deschide porțile suplimentare care există deja";
  if (isSeller(stand) && serviceDiagnosis(stand).diagnosis === "slow") return "Verifică echipa înainte de următorul val";
  if (isSeller(stand) && wait >= 8) return "Deschide încă o casă din capacitatea existentă";
  if (stand.subcategory === "cashless" && wait >= 6) return "Deschide un ghișeu suplimentar";
  if (stand.subcategory === "apa") return "Verifică dozatoarele și recipientele";
  if (stand.subcategory === "incarcare") return "Eliberează cablurile blocate";
  if (stand.subcategory === "prim-ajutor") return "Ține culoarul liber spre cortul medical";
  if (stand.subcategory === "garderoba" && wait >= 6) return "Deschide încă o fereastră de predare";
  return "Ritm ok, ține supravegherea";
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
