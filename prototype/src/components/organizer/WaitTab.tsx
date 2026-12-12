import { festivalPeak } from "../../lib/hours";
import {
  displayedWait,
  FAMILIES,
  FAMILY_LABEL,
  formatMin,
  formatNum,
  waitTrend,
  type DashboardKpis,
} from "../../lib/metrics";
import type { Stand } from "../../types";

export function WaitTab({ kpi, stands, trail }: { kpi: DashboardKpis; stands: Stand[]; trail: Record<string, number[]> }) {
  const peak = festivalPeak(stands);
  const hottest = [...stands].sort((a, b) => displayedWait(b) - displayedWait(a))[0];
  const delta = waitTrend(stands, trail);
  const trend = Math.abs(delta) < 0.05 ? "stabil" : delta > 0 ? "în creștere" : "în scădere";

  return (
    <section className="grid gap-4">
      <div className="rounded-[24px] border border-[#242424] bg-[#111] p-5">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/50">Timp mediu general</p>
        <p className="mt-2 font-display text-5xl font-extrabold tabular-nums">{formatMin(kpi.generalAvgWait)}</p>
        <p className="mt-2 max-w-2xl text-sm text-white/60">
          Media aritmetică a celor {stands.length} puncte. Timpul unui punct = oameni în coadă ÷ ritm de servire. Estimarea merge din
          prima zi și fără POS, din ritmul de servire măsurat pe tip de stand. Festivalurile mari folosesc un singur sistem cashless
          al organizatorului, nu integrări separate per vendor.
        </p>
        <dl className="mt-4 grid gap-3 sm:grid-cols-3">
          <div>
            <dt className="text-[11px] uppercase tracking-[0.12em] text-white/40">Vârf acum</dt>
            <dd className="mt-1 text-sm font-semibold">
              {hottest ? `${hottest.name} · ${formatMin(displayedWait(hottest))}` : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] uppercase tracking-[0.12em] text-white/40">Interval de vârf al zilei</dt>
            <dd className="mt-1 text-sm font-semibold">
              {peak.label} · maxim {formatMin(peak.wait)}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] uppercase tracking-[0.12em] text-white/40">Tendință</dt>
            <dd className="mt-1 text-sm font-semibold">
              {trend} · {formatMin(Math.abs(delta))} față de eșantionul anterior
            </dd>
          </div>
        </dl>
      </div>

      {FAMILIES.map((family) => {
        const snapshot = kpi.families[family];
        const rows = stands
          .filter((stand) => stand.family === family)
          .sort((a, b) => displayedWait(b) - displayedWait(a));
        const scale = snapshot.max || 1;
        return (
          <section key={family} className="rounded-[24px] border border-[#242424] bg-[#111] p-4 md:p-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-extrabold uppercase tracking-wide">{FAMILY_LABEL[family]}</h2>
                <p className="mt-1 text-sm text-white/55">
                  {family === "utilitati" ? "Include toaletele, apa, încărcarea, prim ajutor, cashless și garderoba." : `${snapshot.count} puncte`}
                </p>
              </div>
              <dl className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm sm:grid-cols-4">
                <div>
                  <dt className="text-[11px] uppercase tracking-[0.12em] text-white/40">Medie</dt>
                  <dd className="font-semibold tabular-nums">{formatMin(snapshot.avg)}</dd>
                </div>
                <div>
                  <dt className="text-[11px] uppercase tracking-[0.12em] text-white/40">Maxim</dt>
                  <dd className="font-semibold tabular-nums">{formatMin(snapshot.max)}</dd>
                </div>
                <div>
                  <dt className="text-[11px] uppercase tracking-[0.12em] text-white/40">Deschis</dt>
                  <dd className="font-semibold tabular-nums">
                    {formatNum(snapshot.open, 0)} / {formatNum(snapshot.maxUnits, 0)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] uppercase tracking-[0.12em] text-white/40">Staff</dt>
                  <dd className="font-semibold tabular-nums">{formatNum(snapshot.staff, 0)}</dd>
                </div>
              </dl>
            </div>
            <ul className="mt-4 grid gap-2">
              {rows.map((stand) => {
                const wait = displayedWait(stand);
                return (
                  <li key={stand.id} className="grid items-center gap-2 sm:grid-cols-[minmax(0,1fr)_5rem]">
                    <span className="min-w-0">
                      <span className="flex items-baseline justify-between gap-2 text-sm">
                        <span className="truncate font-semibold">
                          {stand.name}
                          {stand.subcategory === "toalete" ? (
                            <span className="ml-2 text-[10px] uppercase tracking-[0.12em] text-[#c1a5fc]">Toalete</span>
                          ) : null}
                        </span>
                      </span>
                      <span className="mt-1 block h-2 overflow-hidden rounded-full bg-[#242424]">
                        <span
                          className="block h-full rounded-full"
                          style={{
                            width: `${Math.min(100, (wait / scale) * 100)}%`,
                            background: wait >= 12 ? "#ff6a6a" : wait >= 6 ? "#ddbb63" : "#74ca3b",
                          }}
                        />
                      </span>
                    </span>
                    <span className="text-sm font-semibold tabular-nums sm:text-right">{formatMin(wait)}</span>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </section>
  );
}
