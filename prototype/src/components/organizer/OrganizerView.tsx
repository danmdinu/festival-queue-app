import { useState } from "react";
import { detailPane, displayedWait, formatMin, queuePill, STATUS_COLOR, statusFromWait, totals, type DetailPane } from "../../lib/metrics";
import { useStore } from "../../state/store";
import { DaySummaryTab } from "./DaySummaryTab";
import { DetailTab } from "./DetailTab";
import { KpiStrip } from "./KpiStrip";
import { LiveCameraModal } from "./LiveCameraModal";
import { NibiAssistant } from "./NibiAssistant";
import { RankBoards } from "./RankBoards";
import { SafetyBanner } from "./SafetyBanner";
import { WavesTab } from "./WavesTab";

type MainTab = "dashboard" | "val" | "analiza" | "sumar";

const TABS: { id: MainTab; label: string }[] = [
  { id: "dashboard", label: "Dashboard" },
  { id: "val", label: "Predicții val" },
  { id: "analiza", label: "Analiză detaliată" },
  { id: "sumar", label: "Sumar zi" },
];

const JUMPS: { id: DetailPane; label: string }[] = [
  { id: "intrari", label: "Intrări" },
  { id: "food", label: "Food" },
  { id: "bar", label: "Bar" },
  { id: "utilitati", label: "Utilități" },
];

export function OrganizerView() {
  const { state, openCamera, toggleSim } = useStore();
  const [tab, setTab] = useState<MainTab>("dashboard");
  const [pane, setPane] = useState<DetailPane>("intrari");
  const kpi = totals(state.stands);

  function openDetail(next: DetailPane) {
    setPane(next);
    setTab("analiza");
  }

  return (
    <main className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 pb-24 md:px-6">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Secțiuni">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            className={`focus-ring rounded-full px-4 py-2 text-sm font-semibold ${
              tab === item.id ? "bg-[#ffa0d1] text-black" : "border border-[#242424] text-white/80"
            }`}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
        <button
          type="button"
          aria-pressed={state.liveSim}
          className={`focus-ring ml-auto rounded-full px-4 py-2 text-sm font-semibold ${
            state.liveSim ? "bg-[#ffa0d1] text-black" : "border border-[#242424] text-white/80"
          }`}
          onClick={toggleSim}
        >
          Simulare live
        </button>
      </div>

      {tab === "dashboard" && (
        <div className="grid gap-3">
          <NibiAssistant />
          <SafetyBanner stands={state.stands} compact />
          <KpiStrip totals={kpi} essential />
          <section className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
            {JUMPS.map((item) => {
              const rows = state.stands.filter((stand) => detailPane(stand) === item.id);
              const people = rows.reduce((sum, stand) => sum + stand.live.queueCount, 0);
              const avg = rows.length ? rows.reduce((sum, stand) => sum + displayedWait(stand), 0) / rows.length : 0;
              const worst = [...rows].sort((a, b) => displayedWait(b) - displayedWait(a))[0];
              return (
                <button
                  key={item.id}
                  type="button"
                  className="focus-ring rounded-[24px] border border-[#242424] bg-[#111] p-3 text-left"
                  onClick={() => openDetail(item.id)}
                >
                  <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#ffa4d7]">{item.label}</span>
                  <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-[#242424]">
                    <span
                      className="block h-full rounded-full"
                      style={{ width: `${Math.min(100, (avg / 20) * 100)}%`, background: STATUS_COLOR[statusFromWait(avg)] }}
                    />
                  </span>
                  <span className="mt-2 block font-display text-2xl font-extrabold tabular-nums">{formatMin(avg)}</span>
                  <span className="mt-1 block text-xs text-white/50">
                    {people} oameni{worst ? ` · ${queuePill(worst)}` : ""}
                  </span>
                </button>
              );
            })}
          </section>
          <RankBoards stands={state.stands} limit={3} />
        </div>
      )}

      {tab === "val" && <WavesTab stands={state.stands} startedAt={state.showStartedAt} />}
      {tab === "analiza" && (
        <DetailTab
          stands={state.stands}
          trail={state.waitTrail}
          pane={pane}
          onPane={setPane}
          onOpenCamera={openCamera}
        />
      )}
      {tab === "sumar" && <DaySummaryTab stands={state.stands} />}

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
