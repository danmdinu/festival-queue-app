import { Logo } from "./Logo";
import { useNow } from "../lib/useNow";
import { sensorStatus } from "../lib/metrics";
import { useStore } from "../state/store";

export function TopBar() {
  const { state, openCamera, reset } = useStore();
  const now = useNow();
  const sensors = sensorStatus(state.stands);
  const warning = sensors.offline.length > 0;
  const clock = new Date(now).toLocaleTimeString("ro-RO", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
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
          <div
            aria-label="Status senzori"
            data-cameras-offline={sensors.offline.length}
            className={`inline-flex flex-wrap items-center gap-2 rounded-full border px-3 py-1.5 ${
              warning ? "border-[#ff6a6a] bg-[#ff6a6a]/15" : "border-[#242424] bg-[#111]"
            }`}
          >
            <span className={`live-dot size-1.5 rounded-full ${warning ? "bg-[#ff6a6a]" : "bg-[#74ca3b]"}`} />
            <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-white/85">
              {sensors.online}/{sensors.total} camere active · {sensors.pos}
            </span>
            <span className="text-[10px] tabular-nums text-white/45">{clock}</span>
            {warning && (
              <span role="alert" className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#ffb4b4]">
                Cameră offline · {sensors.offline.map((stand) => stand.name).join(", ")}
              </span>
            )}
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#242424] bg-[#111] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/70">
            <span className="size-1.5 rounded-full bg-[#ddbb63]" />
            Date demo simulate
          </span>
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
    </header>
  );
}
