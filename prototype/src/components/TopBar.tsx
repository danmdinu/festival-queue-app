import { Logo } from "./Logo";
import { useStore } from "../state/store";

export function TopBar() {
  const { state, reset } = useStore();

  return (
    <header className="sticky top-0 z-40 border-b border-[#242424]/90 bg-black/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3 md:px-6">
        <div className="flex items-center gap-2.5 text-white">
          <Logo className="size-9" />
          <div>
            <div className="font-display text-[18px] font-extrabold leading-none tracking-[0.18em]">NIBIRU</div>
            <div className="mt-1 text-[10px] uppercase tracking-[0.16em] text-white/50">Dashboard organizator</div>
          </div>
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
