import { useEffect, useRef } from "react";
import { IconClose } from "../icons";
import { formatNum, STATUS_COLOR, STATUS_LABEL, statusOf } from "../../lib/metrics";
import type { Stand } from "../../types";

function dotsFor(count: number): { x: number; y: number }[] {
  const total = Math.min(Math.max(count, 0), 42);
  return Array.from({ length: total }, (_, index) => {
    const t = total <= 1 ? 0.5 : index / (total - 1);
    return {
      x: 86 + t * 150 + Math.sin(index * 1.7) * 12,
      y: 128 - t * 74 + ((index % 3) - 1) * 7,
    };
  });
}

function Feed({ stand }: { stand: Stand }) {
  const status = statusOf(stand);
  return (
    <div className="relative aspect-video overflow-hidden rounded-[20px] border border-[#242424] bg-[#0a0a0a]">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_28%_78%,rgba(193,165,252,0.38),transparent_42%),radial-gradient(circle_at_74%_24%,rgba(255,160,209,0.2),transparent_38%),linear-gradient(#161616,#050505)]" />
      <svg viewBox="0 0 320 180" className="absolute inset-0 h-full w-full" role="img" aria-label={`Flux simulat la ${stand.name}`}>
        <polygon
          points="78,148 46,78 148,34 268,52 246,156"
          fill="rgba(221,187,99,0.08)"
          stroke="#ddbb63"
          strokeWidth="1.4"
          strokeDasharray="5 4"
        />
        {dotsFor(stand.live.queueCount).map((dot, index) => (
          <circle key={index} cx={dot.x} cy={dot.y} r={index % 4 === 0 ? 3.2 : 2.3} fill="rgba(255,255,255,0.82)" />
        ))}
      </svg>
      <div className="scan-line" />
      <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-black/75 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em]">
          <span className="live-dot size-1.5 rounded-full bg-[#ff6a6a]" />
          Flux live simulat · demo
        </span>
        <span className="rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-black" style={{ background: STATUS_COLOR[status] }}>
          {STATUS_LABEL[status]}
        </span>
      </div>
      <p className="absolute bottom-3 right-3 rounded-full border border-[#ddbb63]/50 bg-black/70 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#ddbb63]">
        Zonă ROI
      </p>
      <div className="absolute bottom-3 left-3">
        <p className="font-display text-4xl font-extrabold tabular-nums leading-none">{formatNum(stand.live.queueCount, 0)}</p>
        <p className="mt-1 text-[11px] uppercase tracking-[0.12em] text-white/70">în coadă</p>
      </div>
    </div>
  );
}

export function LiveCameraModal({
  standId,
  stands,
  onPick,
  onClose,
}: {
  standId: string;
  stands: Stand[];
  onPick: (id: string) => void;
  onClose: () => void;
}) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const stand = stands.find((item) => item.id === standId) ?? stands[0];

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeRef.current();
    };
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, []);

  if (!stand) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-3 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cadre-live-title"
        className="max-h-[92vh] w-full max-w-5xl overflow-auto rounded-[24px] border border-[#242424] bg-[#111] p-4 shadow-2xl md:p-5"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#ffa4d7]">Cadre live</p>
            <h2 id="cadre-live-title" className="mt-1 font-display text-2xl font-extrabold uppercase tracking-wide">
              {stand.name}
            </h2>
            <p className="mt-1 text-sm text-white/55">
              {stand.zone} · {stand.live.camera.cameraAngle} · placeholder, fără fotografie reală
            </p>
          </div>
          <button
            type="button"
            className="focus-ring grid size-10 place-items-center rounded-full border border-[#242424]"
            aria-label="Închide cadrele live"
            autoFocus
            onClick={onClose}
          >
            <IconClose className="size-5" />
          </button>
        </div>
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_15rem]">
          <Feed stand={stand} />
          <ul className="grid content-start gap-2">
            {stands.map((item) => {
              const status = statusOf(item);
              const active = item.id === stand.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`focus-ring flex w-full items-center justify-between gap-2 rounded-full border px-3 py-2 text-left text-sm ${
                      active ? "border-[#ffa0d1] bg-[#ffa0d1]/10" : "border-[#242424]"
                    }`}
                    onClick={() => onPick(item.id)}
                  >
                    <span className="min-w-0 truncate">{item.name}</span>
                    <span className="size-2 shrink-0 rounded-full" style={{ background: STATUS_COLOR[status] }} />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}
