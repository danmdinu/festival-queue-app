import { useState } from "react";
import { formatMin, isSeller, queueFamily, queuePill, totals } from "../../lib/metrics";
import { hourlyWait } from "../../lib/hours";
import { useStore } from "../../state/store";
import { KpiStrip } from "./KpiStrip";
import { NibiAssistant } from "./NibiAssistant";
import { LiveCameraModal } from "./LiveCameraModal";
import { DaySummary } from "./DaySummary";
import { OpsQueues, OpsSummary } from "./OpsQueues";
import { RankBoards } from "./RankBoards";
import { SafetyBanner } from "./SafetyBanner";
import { SalesBoard } from "./SalesBoard";
import { StageTimeline } from "./StageTimeline";
import { StandCard } from "./StandCard";
import { WaitBreakdown } from "./WaitBreakdown";

type Pane = "toate" | "val" | "intrari" | "food" | "bar" | "utilitati" | "sumar";

const PANES: { id: Pane; label: string }[] = [
  { id: "toate", label: "Toate" },
  { id: "val", label: "Predicții val" },
  { id: "intrari", label: "Intrări" },
  { id: "food", label: "Food" },
  { id: "bar", label: "Bar" },
  { id: "utilitati", label: "Utilități" },
  { id: "sumar", label: "Sumar al zilei" },
];

export function OrganizerView() {
  const { state, toggleSim, openCamera } = useStore();
  const kpi = totals(state.stands);
  const busiest = [...state.stands].sort((a, b) => b.live.queueCount - a.live.queueCount)[0];
  const [pane, setPane] = useState<Pane>("toate");
  const inPane = (stand: (typeof state.stands)[number]) => pane === "toate" || pane === "val" || queueFamily(stand) === pane;
  const visible = state.stands.filter(inPane);
  const food = state.stands.filter((stand) => stand.category === "mancare");
  const bars = state.stands.filter((stand) => stand.category === "baruri");
  const shownCommercial = pane === "food" ? food : pane === "bar" ? bars : pane === "toate" ? state.stands.filter(isSeller) : [];

  return (
    <main className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-6 pb-24 md:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[13px] font-bold uppercase tracking-[0.12em] text-[#ffa0d1]">NIBIRU</p>
          <h1 className="mt-1 font-display text-3xl font-extrabold uppercase tracking-wide md:text-4xl">
            Dashboard Organizator
          </h1>
          <p className="mt-2 max-w-xl text-sm text-white/60">
            Cozi, vânzări și siguranța culoarelor. Sumarul zilei e în tabul de sus.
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

      <div className="sticky top-[4.25rem] z-30 -mx-4 flex flex-wrap gap-2 bg-black/90 px-4 py-2 backdrop-blur-md md:-mx-6 md:px-6" role="tablist" aria-label="Categorii">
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

      {pane !== "sumar" && (
        <>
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
        </>
      )}

      {pane === "sumar" ? (
        <DaySummary />
      ) : pane === "val" ? (
        <>
          <StageTimeline startedAt={state.showStartedAt} />
          <article className="rounded-[24px] border border-[#242424] bg-[#111] p-4 md:p-5">
            <h2 className="font-display text-xl font-extrabold uppercase tracking-wide">Unde lovește valul</h2>
            <ul className="mt-4 grid gap-3">
              {(["intrari", "food", "bar", "utilitati"] as const).map((family) => {
                const hottest = state.stands
                  .filter((stand) => queueFamily(stand) === family)
                  .map((stand) => {
                    const slots = hourlyWait(stand);
                    const slot = slots.reduce((best, item) => (item.max > best.max ? item : best), slots[0]);
                    return { stand, slot };
                  })
                  .sort((a, b) => b.slot.avg - a.slot.avg)[0];
                if (!hottest) return null;
                return (
                  <li key={family}>
                    <div className="mb-1 flex items-center justify-between gap-3 text-sm">
                      <span>
                        <span className="mr-2 rounded-full border border-[#c1a5fc]/40 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#c1a5fc]">
                          {queuePill(hottest.stand)}
                        </span>
                        {hottest.stand.name}
                      </span>
                      <span className="tabular-nums text-white/70">
                        vârf {hottest.slot.hour} · {formatMin(hottest.slot.max)}
                      </span>
                    </div>
                    <div className="flex h-2 gap-0.5">
                      {hourlyWait(hottest.stand).map((slot) => (
                        <span
                          key={slot.hour}
                          title={`${slot.hour}: ${formatMin(slot.max)}`}
                          className="h-full flex-1 rounded-sm"
                          style={{ background: slot.max >= 12 ? "#ff6a6a" : slot.max >= 6 ? "#ddbb63" : "#74ca3b" }}
                        />
                      ))}
                    </div>
                  </li>
                );
              })}
            </ul>
            <p className="mt-4 text-sm text-white/60">
              Deschide porțile și casele care există deja și mută staff-ul înainte de set, nu după ce coada s-a format.
            </p>
          </article>
        </>
      ) : (
        <>
          {(pane === "toate" || pane === "intrari") && <OpsQueues stands={state.stands} filter="intrari" />}
          {(pane === "toate" || pane === "utilitati") && <OpsQueues stands={state.stands} filter="utilitati" />}
          <WaitBreakdown stands={visible} trail={state.waitTrail} avgWait={kpi.avgWait} />
          {pane === "toate" && <RankBoards stands={state.stands} />}
          {(pane === "toate" || pane === "food" || pane === "bar") && <SalesBoard stands={shownCommercial} />}
        </>
      )}

      {pane !== "sumar" && (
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
      )}

      {pane !== "val" && pane !== "sumar" && shownCommercial.length > 0 && (
        <section>
          <div className="mb-3 flex items-end justify-between gap-3">
            <h2 className="font-display text-xl font-extrabold uppercase tracking-wide">
              {pane === "food" ? "Standuri live · Food" : pane === "bar" ? "Standuri live · Bar" : "Standuri live · Food și Bar"}
            </h2>
            <p className="text-xs text-white/40">
              Actualizat {new Date(state.updatedAt).toLocaleTimeString("ro-RO", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
            </p>
          </div>
          <div className="grid gap-4 xl:grid-cols-2">
            {shownCommercial.map((stand) => (
              <StandCard key={stand.id} stand={stand} />
            ))}
          </div>
        </section>
      )}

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
