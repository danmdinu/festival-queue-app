import { useState } from "react";
import { nextDayActions } from "../../lib/dayPlan";
import { dayStats, festivalPeak, hourlyWait } from "../../lib/hours";
import { formatMin } from "../../lib/metrics";
import { useStore } from "../../state/store";
import type { Stand } from "../../types";

type Group = "toate" | "intrari" | "food" | "bar" | "utilitati";

const FILTERS: { id: Group; label: string }[] = [
  { id: "toate", label: "Toate" },
  { id: "intrari", label: "Intrări" },
  { id: "food", label: "Food" },
  { id: "bar", label: "Bar" },
  { id: "utilitati", label: "Utilități" },
];

function groupOf(stand: Stand): Exclude<Group, "toate"> {
  if (stand.category === "intrari") return "intrari";
  if (stand.category === "mancare") return "food";
  if (stand.category === "baruri") return "bar";
  return "utilitati";
}

function pill(stand: Stand): string {
  return { intrari: "Intrări", food: "Food", bar: "Bar", utilitati: "Utilități" }[groupOf(stand)];
}

function heat(minutes: number): string {
  if (minutes >= 12) return "#ff6a6a";
  if (minutes >= 6) return "#ddbb63";
  return "#74ca3b";
}

function byCongestion(stands: Stand[]): Stand[] {
  return [...stands].sort((a, b) => dayStats(b).max - dayStats(a).max || dayStats(b).avg - dayStats(a).avg);
}

function isCritical(stand: Stand): boolean {
  const stats = dayStats(stand);
  return stats.max >= 12 || (stand.capacity.open < stand.capacity.max && stats.avg >= 8);
}

export function DaySummary() {
  const { state, toggleAction } = useStore();
  const [group, setGroup] = useState<Group>("toate");
  const [criticalOnly, setCriticalOnly] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const stands = state.stands;
  const peak = festivalPeak(stands);
  const bottlenecks = byCongestion(stands.filter((stand) => stand.capacity.open < stand.capacity.max && dayStats(stand).max >= 10)).slice(0, 3);
  const openUnits = stands.reduce((sum, stand) => sum + stand.capacity.open, 0);
  const maxUnits = stands.reduce((sum, stand) => sum + stand.capacity.max, 0);
  const staff = stands.reduce((sum, stand) => sum + stand.capacity.staff, 0);
  const rows = byCongestion(stands.filter((stand) => (group === "toate" || groupOf(stand) === group) && (!criticalOnly || isCritical(stand))));
  const actions = nextDayActions(stands).slice(0, 4);

  return (
    <section id="sumar-zilei" className="grid gap-4">
      <div>
        <h2 className="font-display text-2xl font-extrabold uppercase tracking-wide">Sumar al zilei</h2>
        <p className="mt-1 text-sm text-white/55">Cele mai aglomerate puncte sunt primele. Bara arată 16:00 → 02:00.</p>
      </div>

      <div className="grid gap-3 lg:grid-cols-3">
        <article className="rounded-[24px] border border-[#ff6a6a]/40 bg-[#111] p-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#ffb4b4]">Interval de vârf</p>
          <p className="mt-2 font-display text-3xl font-extrabold">{peak.label}</p>
          <p className="mt-1 text-sm text-white/60">maxim {formatMin(peak.wait)}</p>
        </article>
        <article className="rounded-[24px] border border-[#ddbb63]/40 bg-[#111] p-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#f3e2ae]">Puncte subdimensionate constant</p>
          <ul className="mt-2 grid gap-1 text-sm">
            {bottlenecks.map((stand) => (
              <li key={stand.id} className="flex justify-between gap-3">
                <span className="truncate font-semibold">{stand.name}</span>
                <span className="shrink-0 tabular-nums text-[#ffb4b4]">{formatMin(dayStats(stand).max)}</span>
              </li>
            ))}
          </ul>
        </article>
        <article className="rounded-[24px] border border-[#242424] bg-[#111] p-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/50">Capacitate & staff</p>
          <p className="mt-2 font-display text-3xl font-extrabold tabular-nums">
            {openUnits} / {maxUnits}
          </p>
          <p className="mt-1 text-sm text-white/60">{staff} oameni activi pe toate punctele</p>
        </article>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={group === item.id}
            className={`focus-ring rounded-full px-3 py-1.5 text-xs font-semibold ${
              group === item.id ? "bg-[#ffa0d1] text-black" : "border border-[#242424] text-white/75"
            }`}
            onClick={() => setGroup(item.id)}
          >
            {item.label}
          </button>
        ))}
        <button
          type="button"
          aria-pressed={criticalOnly}
          className={`focus-ring rounded-full px-3 py-1.5 text-xs font-semibold ${
            criticalOnly ? "bg-[#ff6a6a] text-black" : "border border-[#ff6a6a]/50 text-[#ffb4b4]"
          }`}
          onClick={() => setCriticalOnly((value) => !value)}
        >
          Doar critice
        </button>
      </div>

      <div className="grid gap-2">
        {rows.map((stand) => {
          const stats = dayStats(stand);
          const slots = hourlyWait(stand);
          const expanded = openId === stand.id;
          return (
            <article key={stand.id} className="rounded-[24px] border border-[#242424] bg-[#111] px-4 py-3">
              <button type="button" className="focus-ring grid w-full gap-3 text-left lg:grid-cols-[minmax(0,1.1fr)_9.5rem_minmax(0,1.3fr)_8.5rem] lg:items-center" onClick={() => setOpenId(expanded ? null : stand.id)}>
                <span>
                  <span className="block font-semibold">{stand.name}</span>
                  <span className="mt-1 inline-flex rounded-full border border-[#c1a5fc]/40 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#c1a5fc]">
                    {pill(stand)}
                  </span>
                </span>
                <span>
                  <span className="block text-[11px] uppercase tracking-[0.12em] text-white/40">Medie</span>
                  <span className="font-display text-2xl font-extrabold tabular-nums">{formatMin(stats.avg)}</span>
                  <span className="mt-1 block">
                    <span className="rounded-full px-2 py-0.5 text-[11px] font-bold text-black" style={{ background: heat(stats.max) }}>
                      {formatMin(stats.max)} · {stats.peakHour}
                    </span>
                  </span>
                </span>
                <span>
                  <span className="flex h-3 gap-0.5">
                    {slots.map((slot) => (
                      <span
                        key={slot.hour}
                        title={`${slot.hour}: medie ${formatMin(slot.avg)}, max ${formatMin(slot.max)}`}
                        className="h-full flex-1 rounded-sm"
                        style={{ background: heat(slot.avg) }}
                      />
                    ))}
                  </span>
                  <span className="mt-1 flex justify-between text-[10px] text-white/35">
                    <span>16:00</span>
                    <span>02:00</span>
                  </span>
                </span>
                <span className="text-sm">
                  <span className="block tabular-nums">
                    {stand.capacity.open} / {stand.capacity.max} {stand.capacity.unit}
                  </span>
                  <span className="block text-white/50">{stand.capacity.staff} staff activ</span>
                </span>
              </button>
              {expanded && (
                <ul className="mt-3 grid grid-cols-2 gap-1 border-t border-[#242424] pt-3 text-xs sm:grid-cols-4 lg:grid-cols-6">
                  {slots.map((slot) => (
                    <li key={slot.hour} className="rounded-xl bg-[#0a0a0a] px-2 py-1.5">
                      <span className="text-white/45">{slot.hour}</span>
                      <span className="mt-0.5 block font-semibold tabular-nums" style={{ color: heat(slot.max) }}>
                        {formatMin(slot.avg)} · max {formatMin(slot.max)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </article>
          );
        })}
        {rows.length === 0 && <p className="text-sm text-white/50">Niciun punct în filtrul ăsta.</p>}
      </div>

      <div>
        <h3 className="font-display text-xl font-extrabold uppercase tracking-wide">Recomandări pentru ziua următoare</h3>
        <ul className="mt-3 grid gap-2">
          {actions.map((action) => {
            const applied = state.appliedActionIds.includes(action.id);
            return (
              <li key={action.id}>
                <label className={`flex cursor-pointer items-center justify-between gap-3 rounded-[20px] border px-4 py-3 ${applied ? "border-[#74ca3b]/50 bg-[#74ca3b]/10" : "border-[#242424] bg-[#111]"}`}>
                  <span>
                    <span className="block text-sm font-semibold">{action.title}</span>
                    <span className="mt-0.5 block text-xs text-white/50">{action.when}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2 text-xs font-semibold">
                    <input type="checkbox" className="size-4 accent-[#ffa0d1]" checked={applied} onChange={() => toggleAction(action.id)} />
                    Aplică pentru mâine
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
