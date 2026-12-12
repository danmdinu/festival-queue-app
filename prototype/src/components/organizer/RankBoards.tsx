import {
  displayedWait,
  formatMin,
  formatNum,
  isSeller,
  ordersPerMin,
  queuePill,
  queuePressure,
  serviceSeconds,
  STATUS_COLOR,
  statusOf,
} from "../../lib/metrics";
import type { Stand } from "../../types";

export function RankBoards({ stands, limit = 4 }: { stands: Stand[]; limit?: number }) {
  const queues = [...stands].sort((a, b) => b.live.queueCount - a.live.queueCount || displayedWait(b) - displayedWait(a)).slice(0, limit);
  const maxPressure = Math.max(...queues.map((stand) => queuePressure(stand)), 1);
  const speed = stands
    .filter(isSeller)
    .sort((a, b) => ordersPerMin(b) - ordersPerMin(a) || serviceSeconds(a) - serviceSeconds(b))
    .slice(0, limit);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section id="top-cozi" className="rounded-[24px] border border-[#242424] bg-[#111] p-4 md:p-5">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#ffb4b4]">Unde sunt cele mai multe cozi</p>
        <h2 className="mt-1 font-display text-xl font-extrabold uppercase tracking-wide">Top Cozi</h2>
        <ol className="mt-4 grid gap-3">
          {queues.map((stand, index) => {
            const pressure = queuePressure(stand);
            return (
              <li key={stand.id} className="rounded-[20px] border border-[#242424] bg-[#0a0a0a] p-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-white/40">#{index + 1}</p>
                    <p className="mt-1 font-semibold">{stand.name}</p>
                    <p className="mt-1 inline-flex rounded-full border border-[#c1a5fc]/40 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#c1a5fc]">
                      {queuePill(stand)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-2xl font-extrabold tabular-nums">{formatNum(stand.live.queueCount, 0)}</p>
                    <p className="text-[11px] text-white/45">oameni · {formatMin(displayedWait(stand))}</p>
                  </div>
                </div>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#242424]">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${Math.max(8, (pressure / maxPressure) * 100)}%`, background: STATUS_COLOR[statusOf(stand)] }}
                  />
                </div>
                <p className="mt-1 text-[11px] text-white/40">Presiune coadă {formatNum(pressure, 0)}</p>
              </li>
            );
          })}
        </ol>
      </section>

      <section id="top-viteza" className="rounded-[24px] border border-[#242424] bg-[#111] p-4 md:p-5">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#74ca3b]">Unde se vinde cel mai repede</p>
        <h2 className="mt-1 font-display text-xl font-extrabold uppercase tracking-wide">Top Viteză Vânzare</h2>
        <ol className="mt-4 grid gap-3">
          {speed.map((stand, index) => {
            const perMin = ordersPerMin(stand);
            const throughput = Math.round((stand.live.ordersPicked15 / Math.max(1, stand.live.capacity15)) * 100);
            const seconds = serviceSeconds(stand);
            return (
              <li key={stand.id} className="rounded-[20px] border border-[#242424] bg-[#0a0a0a] p-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-white/40">#{index + 1}</p>
                    <p className="mt-1 font-semibold">{stand.name}</p>
                    <p className="text-[11px] text-white/40">{stand.zone}</p>
                  </div>
                  <p className="font-display text-2xl font-extrabold tabular-nums">{formatNum(perMin, 1)}<span className="text-sm text-white/50">/min</span></p>
                </div>
                <p className="mt-2 text-xs text-white/60">
                  Ritm {throughput}% din capacitate · servire {formatNum(seconds, 0)} sec/comandă
                </p>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
