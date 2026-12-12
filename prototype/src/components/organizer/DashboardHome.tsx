import { FAMILIES, FAMILY_LABEL, formatMin, formatNum, formatRon, type DashboardKpis } from "../../lib/metrics";
import type { Stand } from "../../types";
import { NibiAssistant } from "./NibiAssistant";
import { RankColumns } from "./RankColumns";

type Pane = "alerte" | "asteptare" | "incasari" | "top" | "maine";

export function DashboardHome({
  kpi,
  stands,
  onOpen,
}: {
  kpi: DashboardKpis;
  stands: Stand[];
  onOpen: (pane: Pane) => void;
}) {
  return (
    <div className="grid gap-5">
      <NibiAssistant />
      <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <button type="button" className="focus-ring rounded-[24px] border border-[#ff6a6a]/50 bg-[#111] p-4 text-left" onClick={() => onOpen("alerte")}>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#ffb4b4]">Alerte securitate active</p>
          <p className="mt-2 font-display text-4xl font-extrabold tabular-nums" data-kpi="active">
            {formatNum(kpi.alerts.active, 0)}
          </p>
          <p className="mt-1 text-sm text-white/60">
            {formatNum(kpi.alerts.critic, 0)} critice · {formatNum(kpi.alerts.atentie, 0)} atenție
          </p>
        </button>

        <button type="button" className="focus-ring rounded-[24px] border border-[#242424] bg-[#111] p-4 text-left" onClick={() => onOpen("asteptare")}>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/50">Timp mediu de așteptare</p>
          <p className="mt-2 font-display text-4xl font-extrabold tabular-nums" data-kpi="avg">
            {formatMin(kpi.generalAvgWait)}
          </p>
          <p className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-white/70">
            {FAMILIES.map((family) => (
              <span key={family}>
                {FAMILY_LABEL[family]} <span className="font-semibold tabular-nums">{formatMin(kpi.families[family].avg)}</span>
              </span>
            ))}
          </p>
        </button>

        <button type="button" className="focus-ring rounded-[24px] border border-[#242424] bg-[#111] p-4 text-left" onClick={() => onOpen("incasari")}>
          <p className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#74ca3b]">
            Încasări vs. pierderi
            <span className="rounded-full border border-[#ddbb63]/50 px-2 py-0.5 text-[10px] font-semibold normal-case tracking-[0.08em] text-[#ddbb63]">
              Scenariu simulat
            </span>
          </p>
          <p className="mt-2 font-display text-3xl font-extrabold tabular-nums text-[#74ca3b]" data-kpi="revenue">
            {formatRon(kpi.totalRevenue)}
          </p>
          <p className="mt-1 text-sm tabular-nums text-[#ffb4b4]" data-kpi="loss">
            {formatRon(kpi.estimatedLoss)} / oră
          </p>
          <p className="mt-1 text-xs text-white/45">Doar Food + Bar · (scenariu simulat)</p>
        </button>

        <button type="button" className="focus-ring rounded-[24px] border border-[#242424] bg-[#111] p-4 text-left" onClick={() => onOpen("incasari")}>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/50">Comenzi date / preluate</p>
          <p className="mt-2 font-display text-3xl font-extrabold tabular-nums" data-kpi="orders">
            {formatNum(kpi.ordersPlaced, 0)}
            <span className="text-white/40"> / </span>
            {formatNum(kpi.ordersFulfilled, 0)}
          </p>
          <p className="mt-1 text-sm text-white/70">
            {formatNum(kpi.completion * 100, 1)}% preluare · {formatNum(kpi.inProgress, 0)} în așteptare
          </p>
        </button>
      </section>

      <section className="grid gap-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 className="font-display text-xl font-extrabold uppercase tracking-wide">Top 10 cozi și locații libere</h2>
          <button type="button" className="focus-ring text-sm font-semibold text-[#ffa0d1]" onClick={() => onOpen("top")}>
            Deschide tabul
          </button>
        </div>
        <RankColumns stands={stands} />
      </section>
    </div>
  );
}
