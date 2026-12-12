export type StatusName = "verde" | "galben" | "rosu";

export const TICKS_PER_USD = 10_000_000_000;

export function waitStatus(minutes: number): StatusName {
  if (minutes < 5) return "verde";
  if (minutes < 10) return "galben";
  return "rosu";
}

export const statusLabel: Record<StatusName, string> = {
  verde: "Verde",
  galben: "Galben",
  rosu: "Roșu",
};

export const statusHint: Record<StatusName, string> = {
  verde: "sub 5 min",
  galben: "5–10 min",
  rosu: "10 min sau mai mult",
};

export const statusColor: Record<StatusName, string> = {
  verde: "#74ca3b",
  galben: "#ddbb63",
  rosu: "#ff6a6a",
};

export function roFixed(value: number, digits: number): string {
  return value.toLocaleString("ro-RO", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function roInt(value: number): string {
  return Math.round(value).toLocaleString("ro-RO");
}

export function usdFromTicks(ticks: number): number {
  return ticks / TICKS_PER_USD;
}

export function roundTo(value: number, digits: number): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}
