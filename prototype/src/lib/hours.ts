import type { Category, Stand } from "../types";
import { displayedWait } from "./metrics";

export const FESTIVAL_HOURS = ["16:00", "17:00", "18:00", "19:00", "20:00", "21:00", "22:00", "23:00", "00:00", "01:00", "02:00"];

const SHAPE: Record<Category, number[]> = {
  intrari: [1.35, 1.55, 1.15, 0.75, 0.5, 0.4, 0.35, 0.3, 0.28, 0.22, 0.18],
  mancare: [0.35, 0.45, 0.75, 1.15, 1.35, 1.2, 0.95, 0.7, 0.45, 0.3, 0.22],
  baruri: [0.28, 0.32, 0.48, 0.7, 0.95, 1.25, 1.5, 1.35, 1.05, 0.7, 0.4],
  toalete: [0.4, 0.5, 0.7, 0.9, 1.05, 1.35, 1.45, 1.2, 0.85, 0.55, 0.35],
  cashless: [0.5, 0.7, 1.2, 1.4, 1.1, 0.8, 0.6, 0.45, 0.35, 0.25, 0.2],
  apa: [0.8, 1.15, 1.3, 1.0, 0.7, 0.55, 0.45, 0.4, 0.35, 0.3, 0.25],
  garderoba: [1.4, 1.5, 1.1, 0.6, 0.4, 0.35, 0.3, 0.45, 0.7, 0.9, 1.15],
};

export type HourWait = { hour: string; avg: number; max: number };

export function hourlyWait(stand: Stand): HourWait[] {
  const base = Math.max(0.4, displayedWait(stand));
  const shape = SHAPE[stand.category];
  return FESTIVAL_HOURS.map((hour, index) => {
    const avg = Math.round(base * shape[index] * 10) / 10;
    const max = Math.round(avg * 1.4 * 10) / 10;
    return { hour, avg, max };
  });
}

export function peakSlots(stand: Stand): HourWait[] {
  return [...hourlyWait(stand)].sort((a, b) => b.avg - a.avg).slice(0, 2);
}

export function busiestHour(stands: Stand[]): { hour: string; avg: number } {
  const totals = FESTIVAL_HOURS.map((hour, index) => {
    const avg =
      stands.reduce((sum, stand) => sum + displayedWait(stand) * SHAPE[stand.category][index], 0) /
      Math.max(1, stands.length);
    return { hour, avg };
  });
  return totals.sort((a, b) => b.avg - a.avg)[0];
}
