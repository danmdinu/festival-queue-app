import { Logo } from "./Logo";
import { useStore } from "../state/store";
import type { Mode } from "../types";

const MODES: { id: Mode; kicker: string; label: string }[] = [
  { id: "ops", kicker: "Anul 1", label: "Pilot intern" },
  { id: "participant", kicker: "Anul 2", label: "Busyness Map" },
];

export function TopBar() {
  const { state, setMode, reset } = useStore();

  return (
    <header className="sticky top-0 z-40 border-b border-[#242424]/90 bg-black/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3 md:px-6">
        <div className="flex items-center gap-2.5 text-white">
          <Logo className="size-9" />
          <div>
            <div className="font-display text-[18px] font-extrabold leading-none tracking-[0.18em]">NIBIRU</div>
            <div className="mt-1 text-[10px] uppercase tracking-[0.16em] text-white/50">Costinești · cozi</div>
          </div>
        </div>

        <div className="order-last flex w-full rounded-full border border-[#242424] bg-[#111] p-1 sm:order-none sm:mx-auto sm:w-auto">
          {MODES.map((mode) => {
            const active = state.mode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                className={`focus-ring min-w-[9.5rem] flex-1 rounded-full px-4 py-1.5 text-left sm:flex-none ${
                  active ? "bg-[#ffa0d1] text-black" : "text-white/75"
                }`}
                aria-pressed={active}
                onClick={() => setMode(mode.id)}
              >
                <span className="block font-display text-[11px] font-extrabold uppercase tracking-[0.14em]">
                  {mode.kicker}
                </span>
                <span className="block text-[13px] font-medium leading-tight">{mode.label}</span>
              </button>
            );
          })}
        </div>

        <div className="ml-auto flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#242424] bg-[#111] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/70">
            <span className="size-1.5 rounded-full bg-[#ddbb63]" />
            Date demo simulate
          </span>
          {state.telemetrySource === "poc" && (
            <span className="hidden rounded-full border border-[#bce7ff]/40 bg-[#bce7ff]/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#bce7ff] md:inline-flex">
              Cozi din POC
            </span>
          )}
          <button
            type="button"
            className="focus-ring rounded-full border border-[#242424] px-3 py-1.5 text-[12px] font-medium text-white/80"
            onClick={reset}
          >
            Resetează
          </button>
        </div>
      </div>
    </header>
  );
}
