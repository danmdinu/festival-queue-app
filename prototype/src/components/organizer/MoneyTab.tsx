import {
  balking,
  displayedWait,
  formatMin,
  formatNum,
  formatRon,
  isSeller,
  serviceDiagnosis,
  standRevenue,
  type DashboardKpis,
} from "../../lib/metrics";
import type { Stand } from "../../types";

function share(value: number, max: number): string {
  if (!(max > 0)) return "0%";
  return `${Math.min(100, (value / max) * 100)}%`;
}

function Split({
  title,
  food,
  bar,
  format,
  foodColor,
  barColor,
}: {
  title: string;
  food: number;
  bar: number;
  format: (value: number) => string;
  foodColor: string;
  barColor: string;
}) {
  const max = Math.max(food, bar, 1);
  return (
    <div>
      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/45">{title}</p>
      <div className="mt-2 grid gap-2">
        <div>
          <div className="mb-1 flex justify-between text-sm">
            <span>Food</span>
            <span className="font-semibold tabular-nums">{format(food)}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-[#242424]">
            <div className="h-full rounded-full" style={{ width: share(food, max), background: foodColor }} />
          </div>
        </div>
        <div>
          <div className="mb-1 flex justify-between text-sm">
            <span>Bar</span>
            <span className="font-semibold tabular-nums">{format(bar)}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-[#242424]">
            <div className="h-full rounded-full" style={{ width: share(bar, max), background: barColor }} />
          </div>
        </div>
      </div>
    </div>
  );
}

export function MoneyTab({ kpi, stands }: { kpi: DashboardKpis; stands: Stand[] }) {
  const sellers = stands.filter(isSeller).sort((a, b) => standRevenue(b) - standRevenue(a) || a.name.localeCompare(b.name, "ro"));
  const byLoss = [...sellers].sort((a, b) => balking(b).lostRonPerHour - balking(a).lostRonPerHour);
  const lossLeaders = byLoss.filter((stand) => balking(stand).lostRonPerHour > 0).slice(0, 5);

  return (
    <section className="grid gap-4">
      <div>
        <h2 className="font-display text-2xl font-extrabold uppercase tracking-wide">Încasări și comenzi</h2>
        <p className="mt-1 max-w-3xl text-sm text-white/60">
          Sumele în RON sunt un scenariu simulat. Încasările sunt preț × bucăți, doar la Food și Bar. Pierderea pe oră pornește când
          așteptarea trece de 10 min: oameni/oră = ritm × 60 × min(0,55, (W − 8) / 20), înmulțit cu prețul produsului. Intrările și
          utilitățile, inclusiv toaletele, adaugă 0. Cashless-ul e un singur sistem al organizatorului, nu câte o integrare per vendor.
          Fără POS, așteptarea se estimează din prima zi după ritmul de servire al tipului de stand.
        </p>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <article className="rounded-[24px] border border-[#74ca3b]/40 bg-[#111] p-4">
          <p className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#74ca3b]">
            Încasări
            <span className="rounded-full border border-[#ddbb63]/50 px-2 py-0.5 text-[10px] font-semibold normal-case tracking-[0.08em] text-[#ddbb63]">
              Scenariu simulat
            </span>
          </p>
          <p className="mt-2 font-display text-4xl font-extrabold tabular-nums">{formatRon(kpi.totalRevenue)}</p>
          <div className="mt-4">
            <Split title="Food și Bar" food={kpi.foodRevenue} bar={kpi.barRevenue} format={(value) => formatRon(value)} foodColor="#74ca3b" barColor="#c1a5fc" />
          </div>
          <p className="mt-3 text-xs text-white/45">
            Food {formatRon(kpi.foodRevenue)} + Bar {formatRon(kpi.barRevenue)} = {formatRon(kpi.totalRevenue)}
          </p>
        </article>
        <article className="rounded-[24px] border border-[#ff6a6a]/40 bg-[#111] p-4">
          <p className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#ffb4b4]">
            Pierderi estimate / oră
            <span className="rounded-full border border-[#ddbb63]/50 px-2 py-0.5 text-[10px] font-semibold normal-case tracking-[0.08em] text-[#ddbb63]">
              Scenariu simulat
            </span>
          </p>
          <p className="mt-2 font-display text-4xl font-extrabold tabular-nums">{formatRon(kpi.estimatedLoss)}</p>
          <p className="mt-1 text-sm text-white/60">{formatNum(kpi.balkPeoplePerHour, 0)} oameni care pleacă / oră</p>
          <div className="mt-4">
            <Split title="Food și Bar" food={kpi.foodLoss} bar={kpi.barLoss} format={(value) => formatRon(value)} foodColor="#ff6a6a" barColor="#ddbb63" />
          </div>
        </article>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <article className="rounded-[24px] border border-[#242424] bg-[#111] p-4">
          <h3 className="font-display text-lg font-extrabold uppercase tracking-wide">Cele mai mari încasări (scenariu simulat)</h3>
          <ul className="mt-3 grid gap-2">
            {sellers.slice(0, 5).map((stand) => (
              <li key={stand.id} className="flex justify-between gap-3 text-sm">
                <span className="truncate">{stand.name}</span>
                <span className="shrink-0 font-semibold tabular-nums">{formatRon(standRevenue(stand))}</span>
              </li>
            ))}
          </ul>
        </article>
        <article className="rounded-[24px] border border-[#242424] bg-[#111] p-4">
          <h3 className="font-display text-lg font-extrabold uppercase tracking-wide">Cel mai mare risc de pierdere (scenariu simulat)</h3>
          <ul className="mt-3 grid gap-2">
            {lossLeaders.length === 0 && <li className="text-sm text-white/50">Nicio coadă nu trece de 10 minute.</li>}
            {lossLeaders.map((stand) => (
              <li key={stand.id} className="flex justify-between gap-3 text-sm">
                <span className="truncate">
                  {stand.name}
                  <span className="ml-2 text-white/40">{formatMin(displayedWait(stand))}</span>
                </span>
                <span className="shrink-0 font-semibold tabular-nums text-[#ffb4b4]">{formatRon(balking(stand).lostRonPerHour)}/h</span>
              </li>
            ))}
          </ul>
        </article>
      </div>

      <article className="rounded-[24px] border border-[#242424] bg-[#111] p-4 md:p-5">
        <h3 className="font-display text-lg font-extrabold uppercase tracking-wide">Comenzi date și preluate</h3>
        <p className="mt-1 text-sm text-white/55">În așteptare = date − preluate. Rata = preluate ÷ date.</p>
        <dl className="mt-4 grid gap-3 sm:grid-cols-4">
          <div>
            <dt className="text-[11px] uppercase tracking-[0.12em] text-white/40">Date</dt>
            <dd className="font-display text-3xl font-extrabold tabular-nums">{formatNum(kpi.ordersPlaced, 0)}</dd>
          </div>
          <div>
            <dt className="text-[11px] uppercase tracking-[0.12em] text-white/40">Preluate</dt>
            <dd className="font-display text-3xl font-extrabold tabular-nums">{formatNum(kpi.ordersFulfilled, 0)}</dd>
          </div>
          <div>
            <dt className="text-[11px] uppercase tracking-[0.12em] text-white/40">În așteptare</dt>
            <dd className="font-display text-3xl font-extrabold tabular-nums">{formatNum(kpi.inProgress, 0)}</dd>
          </div>
          <div>
            <dt className="text-[11px] uppercase tracking-[0.12em] text-white/40">Rată preluare</dt>
            <dd className="font-display text-3xl font-extrabold tabular-nums">{formatNum(kpi.completion * 100, 1)}%</dd>
          </div>
        </dl>
        <p className="mt-3 text-sm text-white/70">
          Food {formatNum(kpi.foodOrders.placed, 0)} date / {formatNum(kpi.foodOrders.picked, 0)} preluate · Bar{" "}
          {formatNum(kpi.barOrders.placed, 0)} date / {formatNum(kpi.barOrders.picked, 0)} preluate
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="text-[11px] uppercase tracking-[0.12em] text-white/40">
              <tr>
                <th className="py-2 font-semibold">Stand</th>
                <th className="py-2 font-semibold">Date</th>
                <th className="py-2 font-semibold">Preluate</th>
                <th className="py-2 font-semibold">În așteptare</th>
                <th className="py-2 font-semibold">Rată</th>
                <th className="py-2 font-semibold">Servire</th>
              </tr>
            </thead>
            <tbody>
              {sellers.map((stand) => {
                const placed = stand.live.ordersPlaced15;
                const picked = stand.live.ordersPicked15;
                const rate = placed === 0 ? 0 : picked / placed;
                const speed = serviceDiagnosis(stand);
                return (
                  <tr key={stand.id} className="border-t border-[#242424]">
                    <td className="py-2 pr-3">
                      <span className="font-semibold">{stand.name}</span>
                      <span className="ml-2 text-[10px] uppercase tracking-[0.12em] text-[#c1a5fc]">
                        {stand.family === "food" ? "Food" : "Bar"}
                      </span>
                    </td>
                    <td className="py-2 tabular-nums">{formatNum(placed, 0)}</td>
                    <td className="py-2 tabular-nums">{formatNum(picked, 0)}</td>
                    <td className="py-2 tabular-nums">{formatNum(placed - picked, 0)}</td>
                    <td className="py-2 tabular-nums">{formatNum(rate * 100, 1)}%</td>
                    <td className="py-2 tabular-nums">{formatNum(speed.seconds, 0)} sec</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </article>
    </section>
  );
}
