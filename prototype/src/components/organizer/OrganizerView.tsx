import { useState } from "react";
import { isSeller, matchesQueueFilter, totals, type QueueFamily } from "../../lib/metrics";
import { useStore } from "../../state/store";
import { KpiStrip } from "./KpiStrip";
import { NibiAssistant } from "./NibiAssistant";
import { LiveCameraModal } from "./LiveCameraModal";
import { NextDayPlan } from "./NextDayPlan";
import { OpsQueues, OpsSummary } from "./OpsQueues";
import { RankBoards } from "./RankBoards";
import { SafetyBanner } from "./SafetyBanner";
import { SalesBoard } from "./SalesBoard";
import { StageTimeline } from "./StageTimeline";
import { StandCard } from "./StandCard";
import { WaitBreakdown } from "./WaitBreakdown";

export function OrganizerView() {
  const { state, toggleSim, openCamera } = useStore();
  const kpi = totals(state.stands);
  const busiest = [...state.stands].sort((a, b) => b.live.queueCount - a.live.queueCount)[0];
  const [filter, setFilter] = useState<"toate" | QueueFamily>("toate");
  const visible = state.stands.filter((stand) => matchesQueueFilter(stand, filter));
  const commercial = visible.filter(isSeller);
  const filters = [
    ["toate", "Toate"],
    ["comercial", "Food & Bar"],
    ["intrari", "Intrări"],
    ["toalete", "Toalete"],
    ["utilitati", "Utilități"],
  ] as const;

  return (
    <main className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-6 pb-24 md:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[13px] font-bold uppercase tracking-[0.12em] text-[#ffa0d1]">NIBIRU</p>
          <h1 className="mt-1 font-display text-3xl font-extrabold uppercase tracking-wide md:text-4xl">
            Dashboard Organizator
          </h1>
          <p className="mt-2 max-w-xl text-sm text-white/60">
            Cozi, vânzări și siguranța culoarelor, în același ecran. La final de zi rămân acțiunile pentru mâine.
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

      <NibiAssistant />
      <SafetyBanner stands={state.stands} />
      <KpiStrip totals={kpi} />
      <OpsSummary stands={state.stands} />

      <details className="text-xs text-white/45">
        <summary className="cursor-pointer text-[#ffa4d7]">Cum estimăm abandonul</summary>
        <p className="mt-2 max-w-3xl leading-relaxed">
          Când W trece de 10 min, o parte din ritmul de sosire pleacă fără să cumpere. Oameni/oră = λ × 60 × min(0,55, (W − 8) / 20).
          Venitul pierdut e acei oameni × bonul mediu. Date demo simulate.
        </p>
      </details>

      <div className="flex flex-wrap gap-2" role="toolbar" aria-label="Filtru cozi">
        {filters.map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={filter === id}
            className={`focus-ring rounded-full px-3 py-1.5 text-xs font-semibold ${
              filter === id ? "bg-[#ffa0d1] text-black" : "border border-[#242424] text-white/75"
            }`}
            onClick={() => setFilter(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <OpsQueues stands={state.stands} filter={filter} />

      <StageTimeline startedAt={state.showStartedAt} />
      <WaitBreakdown stands={visible} trail={state.waitTrail} avgWait={kpi.avgWait} />
      <RankBoards stands={state.stands} />
      <SalesBoard stands={state.stands} />

      <section id="cadre-live" className="flex flex-wrap items-center justify-between gap-3 rounded-[24px] border border-[#242424] bg-[#111] p-4 md:p-5">
        <div>
          <h2 className="font-display text-xl font-extrabold uppercase tracking-wide">Cadre live</h2>
          <p className="mt-1 max-w-xl text-sm text-white/55">
            Deschide fluxul simulat al oricărui stand: status, zona ROI și numărul din coadă. Fără fotografii de la eveniment.
          </p>
        </div>
        <button
          type="button"
          className="focus-ring rounded-full bg-[#ffa0d1] px-4 py-2 text-sm font-semibold text-black"
          onClick={() => busiest && openCamera(busiest.id)}
        >
          Cadre live
        </button>
      </section>

      {commercial.length > 0 && (
        <section>
          <div className="mb-3 flex items-end justify-between gap-3">
            <h2 className="font-display text-xl font-extrabold uppercase tracking-wide">Standuri live · Food & Bar</h2>
            <p className="text-xs text-white/40">
              Actualizat {new Date(state.updatedAt).toLocaleTimeString("ro-RO", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
            </p>
          </div>
          <div className="grid gap-4 xl:grid-cols-2">
            {commercial.map((stand) => (
              <StandCard key={stand.id} stand={stand} />
            ))}
          </div>
        </section>
      )}

      <NextDayPlan />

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
