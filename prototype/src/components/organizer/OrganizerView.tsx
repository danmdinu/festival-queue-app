import { totals } from "../../lib/metrics";
import { formatRon } from "../../lib/metrics";
import { useStore } from "../../state/store";
import { KpiStrip } from "./KpiStrip";
import { PocPanel } from "./PocPanel";
import { StandCard } from "./StandCard";

export function OrganizerView() {
  const { state, toggleSim, toggleRedistribute } = useStore();
  const kpi = totals(state.stands, state.promos);
  const claim = state.claims[state.claims.length - 1];
  const simOn = state.liveSim && state.telemetrySource === "sim";

  return (
    <main className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-6 md:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[13px] font-bold uppercase tracking-[0.12em] text-[#ffa0d1]">Ops organizator</p>
          <h1 className="mt-1 font-display text-3xl font-extrabold uppercase tracking-wide md:text-4xl">Cozi și venit, live</h1>
          <p className="mt-2 max-w-xl text-sm text-white/60">
            Pilot intern pentru NIBIRU Costinești. Vezi coada, capacitatea și riscul de venit înainte să se înghesuie la un singur stand.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            aria-pressed={simOn}
            className={`focus-ring rounded-full px-4 py-2 text-sm font-semibold ${
              simOn ? "bg-[#ffa0d1] text-black" : "border border-[#242424] text-white/80"
            }`}
            onClick={toggleSim}
          >
            Simulare live
          </button>
          <button
            type="button"
            aria-pressed={state.redistribute}
            className={`focus-ring rounded-full px-4 py-2 text-sm font-semibold ${
              state.redistribute ? "bg-[#ffa0d1] text-black" : "border border-[#ff93d9] text-[#ffa4d7]"
            }`}
            onClick={toggleRedistribute}
          >
            Simulează redistribuire
          </button>
        </div>
      </div>

      {state.shiftSummary && (
        <p role="status" className="rounded-[20px] border border-[#ff93d9]/60 bg-[#ffa0d1]/10 px-4 py-3 text-sm">
          {state.shiftSummary}
        </p>
      )}
      {claim && (
        <p className="rounded-[20px] border border-[#242424] bg-[#0a0a0a] px-4 py-3 text-sm text-[#ffa4d7]">
          Revendicare din aplicație: {claim.standName} · −{claim.discount}% · {formatRon(claim.totalRon, 2)}
        </p>
      )}

      <KpiStrip totals={kpi} />

      <details className="text-xs text-white/45">
        <summary className="cursor-pointer text-[#ffa4d7]">Cum estimăm venitul</summary>
        <p className="mt-2 max-w-3xl leading-relaxed">
          Risc = (serviri văzute − POS) × bon mediu când diferența trece de 15%, plus abandon estimat când W este cel puțin 12 min.
          Protejat = comenzile mutate pe standul cu promo × bon × (1 − discount). Date demo simulate, nu încasări reale.
        </p>
      </details>

      <PocPanel />

      <section>
        <div className="mb-3 flex items-end justify-between gap-3">
          <h2 className="font-display text-xl font-extrabold uppercase tracking-wide">Standuri · Costinești</h2>
          <p className="text-xs text-white/40">
            Actualizat {new Date(state.updatedAt).toLocaleTimeString("ro-RO", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
          </p>
        </div>
        <div className="grid gap-4 xl:grid-cols-2">
          {state.stands.map((stand) => (
            <StandCard key={stand.id} stand={stand} />
          ))}
        </div>
      </section>
    </main>
  );
}
