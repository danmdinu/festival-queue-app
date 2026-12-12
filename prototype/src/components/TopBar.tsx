import { Logo } from "./Logo";
import { useStore } from "../state/store";

const DEMO_BANNER =
  "Scenarii simulate la 4 momente din festival. Logica de decizie e funcțională; datele vin din camere și POS în pilot.";

export function TopBar() {
  const { state, openCamera, reset } = useStore();
  const busiest = [...state.stands].sort((a, b) => b.live.queueCount - a.live.queueCount)[0];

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

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="focus-ring rounded-full bg-[#ffa0d1] px-3 py-1.5 text-[12px] font-semibold text-black"
            onClick={() => busiest && openCamera(busiest.id)}
          >
            Cadre live
          </button>
          <button
            type="button"
            className="focus-ring rounded-full border border-[#242424] px-3 py-1.5 text-[12px] font-medium text-white/80"
            onClick={reset}
          >
            Resetează
          </button>
        </div>
      </div>
      <p className="mx-auto max-w-7xl px-4 pb-3 text-xs leading-relaxed text-white/70 md:px-6">{DEMO_BANNER}</p>
    </header>
  );
}
