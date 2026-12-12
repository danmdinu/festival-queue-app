import { STATUS_COLOR, displayedWait, statusOf } from "../../lib/metrics";
import type { Promo, Stand } from "../../types";

export function BusynessMap({
  stands,
  visible,
  promos,
  selected,
  onSelect,
}: {
  stands: Stand[];
  visible: Set<string>;
  promos: Record<string, Promo>;
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <div>
      <div className="relative aspect-square overflow-hidden rounded-[24px] border border-[#242424] bg-[#0a0a0a]">
        <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full">
          <defs>
            <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#16384a" />
              <stop offset="100%" stopColor="#0b1e28" />
            </linearGradient>
            <radialGradient id="stage" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#c1a5fc" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#c1a5fc" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="100" height="100" fill="#0a0a0a" />
          <path d="M0 0h100v18c-18 7-40 1-58 5S16 30 0 23Z" fill="url(#sea)" />
          <path d="M0 12c14-3 24 2 38 0s24-3 36 0 16 1 26-1" fill="none" stroke="#bce7ff" strokeOpacity="0.45" strokeWidth="0.45" />
          <path d="M0 16c16-2 28 2 42 0s26-2 36 1 14 0 22-2" fill="none" stroke="#bce7ff" strokeOpacity="0.25" strokeWidth="0.35" />
          <path d="M0 18c22 7 48 2 72 6 10 1.4 20 0 28-2v14c-24 5-52 0-78 4C14 42 6 36 0 32Z" fill="#ddbb63" fillOpacity="0.14" />
          <ellipse cx="58" cy="82" rx="18" ry="10" fill="url(#stage)" />
          <rect x="46" y="78" width="24" height="8" rx="2" fill="#111" stroke="#242424" strokeWidth="0.45" />
          <rect x="12" y="44" width="26" height="14" rx="3" fill="#111" stroke="#242424" strokeWidth="0.4" />
          <rect x="62" y="48" width="28" height="14" rx="3" fill="#111" stroke="#242424" strokeWidth="0.4" />
          <rect x="36" y="58" width="28" height="12" rx="3" fill="#111" stroke="#242424" strokeWidth="0.4" />
          <rect x="10" y="68" width="22" height="11" rx="3" fill="#111" stroke="#242424" strokeWidth="0.4" />
          <path d="M8 86h18v8H8z" fill="none" stroke="#ffa0d1" strokeOpacity="0.8" strokeWidth="0.5" />
          <path d="M50 34v56M30 51h44M18 74h20" stroke="#242424" strokeWidth="0.7" fill="none" />
          <text x="50" y="8" textAnchor="middle" fill="#bce7ff" fontSize="3.2" letterSpacing="0.28" stroke="#0b1e28" strokeWidth="0.45" paintOrder="stroke">
            MAREA NEAGRĂ
          </text>
          <text x="13" y="43" fill="#ffffff" fillOpacity="0.78" fontSize="2.7" stroke="#0a0a0a" strokeWidth="0.5" paintOrder="stroke">
            FOOD NORD
          </text>
          <text x="63" y="47" fill="#ffffff" fillOpacity="0.78" fontSize="2.7" stroke="#0a0a0a" strokeWidth="0.5" paintOrder="stroke">
            FOOD SUD
          </text>
          <text x="37" y="57" fill="#ffffff" fillOpacity="0.78" fontSize="2.6" stroke="#0a0a0a" strokeWidth="0.5" paintOrder="stroke">
            CASHLESS
          </text>
          <text x="58" y="75.6" textAnchor="middle" fill="#c1a5fc" fontSize="2.7" stroke="#0a0a0a" strokeWidth="0.5" paintOrder="stroke">
            MAIN STAGE
          </text>
          <text x="11" y="67" fill="#ffffff" fillOpacity="0.75" fontSize="2.6" stroke="#0a0a0a" strokeWidth="0.5" paintOrder="stroke">
            GARDEN
          </text>
          <text x="56" y="23" fill="#ffffff" fillOpacity="0.9" fontSize="2.7" stroke="#0a0a0a" strokeWidth="0.5" paintOrder="stroke">
            BEACH BAR
          </text>
          <text x="24" y="91" fill="#ffa4d7" fontSize="2.7" stroke="#0a0a0a" strokeWidth="0.5" paintOrder="stroke">
            INTRARE
          </text>
        </svg>
        {stands.map((stand) => {
          const shown = visible.has(stand.id);
          const promo = promos[stand.id]?.active;
          const status = statusOf(stand);
          const wait = Math.round(displayedWait(stand));
          return (
            <button
              key={stand.id}
              type="button"
              className="focus-ring absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${stand.x}%`, top: `${stand.y}%`, opacity: shown ? 1 : 0.28 }}
              aria-label={`${stand.name}, ${wait} minute`}
              aria-pressed={selected === stand.id}
              onClick={() => shown && onSelect(stand.id)}
            >
              {promo && shown && (
                <span className="pin-ring pointer-events-none absolute inset-0 rounded-full border-2 border-[#ffa0d1]" />
              )}
              <span
                className={`relative grid size-8 place-items-center rounded-full text-[11px] font-bold text-black ${
                  selected === stand.id ? "ring-2 ring-white" : ""
                }`}
                style={{ background: STATUS_COLOR[status] }}
              >
                {wait}
              </span>
            </button>
          );
        })}
      </div>
      <div className="mt-2 flex flex-wrap gap-3 text-[10px] uppercase tracking-[0.12em] text-white/55">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-[#74ca3b]" /> Liber
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-[#ddbb63]" /> Moderat
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-[#ff6a6a]" /> Aglomerat
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full border border-[#ffa0d1]" /> Promo
        </span>
      </div>
    </div>
  );
}
