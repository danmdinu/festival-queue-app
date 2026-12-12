import {
  displayedWait,
  formatMin,
  formatNum,
  STATUS_COLOR,
  STATUS_LABEL,
  statusOf,
} from "../../lib/metrics";
import type { Stand } from "../../types";

function Spark({ values, color }: { values: number[]; color: string }) {
  if (values.length < 2) return null;
  const max = Math.max(...values, 0.1);
  const d = values
    .map((value, index) => {
      const x = (index / (values.length - 1)) * 64;
      const y = 18 - (value / max) * 16;
      return `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");
  return (
    <svg viewBox="0 0 64 20" className="h-5 w-16" aria-hidden="true">
      <path d={d} fill="none" stroke={color} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

export function WaitBreakdown({
  stands,
  trail,
  avgWait,
}: {
  stands: Stand[];
  trail: Record<string, number[]>;
  avgWait: number;
}) {
  const rows = [...stands].sort((a, b) => displayedWait(b) - displayedWait(a));
  const scale = Math.max(20, ...rows.map((stand) => displayedWait(stand)));

  return (
    <section id="asteptare" className="rounded-[24px] border border-[#242424] bg-[#111] p-4 md:p-5">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#ffa4d7]">Defalcat pe locații</p>
          <h2 className="mt-1 font-display text-xl font-extrabold uppercase tracking-wide">Timp de așteptare</h2>
        </div>
        <p className="text-sm text-white/70">
          General <span className="font-semibold text-white">{formatMin(avgWait)}</span>
        </p>
      </div>
      <ul className="grid gap-2">
        {rows.map((stand) => {
          const wait = displayedWait(stand);
          const status = statusOf(stand);
          const width = Math.max(4, Math.min(100, (wait / scale) * 100));
          return (
            <li key={stand.id} className="grid grid-cols-[minmax(0,1.1fr)_auto] items-center gap-3 sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)_auto_auto]">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{stand.name}</p>
                <p className="truncate text-[11px] text-white/40">{stand.zone}</p>
              </div>
              <div className="col-span-2 h-2 overflow-hidden rounded-full bg-[#242424] sm:col-span-1">
                <div className="h-full rounded-full" style={{ width: `${width}%`, background: STATUS_COLOR[status] }} />
              </div>
              <span
                className="justify-self-start rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-black sm:justify-self-end"
                style={{ background: STATUS_COLOR[status] }}
              >
                {STATUS_LABEL[status]}
              </span>
              <div className="flex items-center justify-end gap-2">
                <Spark values={trail[stand.id] ?? []} color={STATUS_COLOR[status]} />
                <div className="text-right">
                  <p className="text-sm font-semibold tabular-nums">{formatMin(wait)}</p>
                  <p className="text-[10px] tabular-nums text-white/40">{formatNum(stand.live.queueCount, 0)} oameni</p>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
