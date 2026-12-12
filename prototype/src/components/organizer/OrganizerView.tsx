import { useState } from "react";
import {
  balking,
  dashboardKpis,
  displayedWait,
  standRevenue,
  type DashboardKpis,
} from "../../lib/metrics";
import { useStore } from "../../state/store";
import type { Stand } from "../../types";
import { DashboardHome } from "./DashboardHome";
import { DaySummary } from "./DaySummary";
import { LiveCameraModal } from "./LiveCameraModal";
import { MoneyTab } from "./MoneyTab";
import { RankColumns } from "./RankColumns";
import { SecurityTab } from "./SecurityTab";
import { WaitTab } from "./WaitTab";

type Pane = "dashboard" | "alerte" | "asteptare" | "incasari" | "top" | "maine";

const PANES: { id: Pane; label: string }[] = [
  { id: "dashboard", label: "Dashboard" },
  { id: "alerte", label: "Alerte Securitate" },
  { id: "asteptare", label: "Timp de așteptare" },
  { id: "incasari", label: "Încasări & Comenzi" },
  { id: "top", label: "Top 10" },
  { id: "maine", label: "Recomandări" },
];

function KpiLedger({ stands, kpi }: { stands: Stand[]; kpi: DashboardKpis }) {
  return (
    <div id="kpi-ledger" hidden>
      <div
        id="kpi-head"
        data-avg={kpi.generalAvgWait}
        data-food={kpi.families.food.avg}
        data-bar={kpi.families.bar.avg}
        data-intrari={kpi.families.intrari.avg}
        data-util={kpi.families.utilitati.avg}
        data-revenue={kpi.totalRevenue}
        data-food-revenue={kpi.foodRevenue}
        data-bar-revenue={kpi.barRevenue}
        data-loss={kpi.estimatedLoss}
        data-placed={kpi.ordersPlaced}
        data-picked={kpi.ordersFulfilled}
        data-progress={kpi.inProgress}
        data-active={kpi.alerts.active}
      />
      <ul id="kpi-points">
        {stands.map((stand) => (
          <li
            key={stand.id}
            data-id={stand.id}
            data-family={stand.family}
            data-sub={stand.subcategory}
            data-wait={displayedWait(stand)}
            data-revenue={standRevenue(stand)}
            data-loss={balking(stand).lostRonPerHour}
            data-placed={stand.live.ordersPlaced15}
            data-picked={stand.live.ordersPicked15}
            data-name={stand.name}
          />
        ))}
      </ul>
    </div>
  );
}

export function OrganizerView() {
  const { state, toggleSim, openCamera } = useStore();
  const kpi = dashboardKpis(state.stands);
  const [pane, setPane] = useState<Pane>("dashboard");

  return (
    <main className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-6 pb-24 md:px-6">
      <KpiLedger stands={state.stands} kpi={kpi} />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[13px] font-bold uppercase tracking-[0.12em] text-[#ffa0d1]">NIBIRU</p>
          <h1 className="mt-1 font-display text-3xl font-extrabold uppercase tracking-wide md:text-4xl">
            Dashboard Organizator
          </h1>
          <p className="mt-2 max-w-xl text-sm text-white/60">
            Patru categorii: Food, Bar, Intrări și Utilități. Toaletele sunt în Utilități. Date demo simulate.
          </p>
        </div>
        <button
          type="button"
          aria-pressed={state.liveSim}
          className={`focus-ring rounded-full px-4 py-2 text-sm font-semibold ${
            state.liveSim ? "bg-[#ffa0d1] text-black" : "border border-[#242424] text-white/80"
          }`}
          onClick={toggleSim}
        >
          Simulare live
        </button>
      </div>

      <div
        className="sticky top-[4.25rem] z-30 -mx-4 flex flex-wrap gap-2 bg-black/90 px-4 py-2 backdrop-blur-md md:-mx-6 md:px-6"
        role="tablist"
        aria-label="Secțiuni"
      >
        {PANES.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={pane === item.id}
            className={`focus-ring rounded-full px-4 py-2 text-sm font-semibold ${
              pane === item.id ? "bg-[#ffa0d1] text-black" : "border border-[#242424] text-white/80"
            }`}
            onClick={() => setPane(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {pane === "dashboard" && <DashboardHome kpi={kpi} stands={state.stands} onOpen={setPane} />}
      {pane === "alerte" && <SecurityTab kpi={kpi} stands={state.stands} />}
      {pane === "asteptare" && <WaitTab kpi={kpi} stands={state.stands} trail={state.waitTrail} />}
      {pane === "incasari" && <MoneyTab kpi={kpi} stands={state.stands} />}
      {pane === "top" && (
        <section className="grid gap-3">
          <h2 className="font-display text-2xl font-extrabold uppercase tracking-wide">Top 10 cozi și locații libere</h2>
          <RankColumns stands={state.stands} />
        </section>
      )}
      {pane === "maine" && <DaySummary />}

      {state.cameraStandId && (
        <LiveCameraModal
          standId={state.cameraStandId}
          stands={state.stands}
          onPick={openCamera}
          onClose={() => openCamera(null)}
        />
      )}
    </main>
  );
}
