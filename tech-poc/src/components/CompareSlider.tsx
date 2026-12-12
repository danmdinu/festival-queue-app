import { useEffect, useState } from "react";

type Props = {
  rawSrc: string;
  detSrc: string;
  rawAlt: string;
  detAlt: string;
  width: number;
  height: number;
  blur: boolean;
};

export function CompareSlider({ rawSrc, detSrc, rawAlt, detAlt, width, height, blur }: Props) {
  const [pos, setPos] = useState(62);

  useEffect(() => {
    setPos(62);
  }, [rawSrc, detSrc]);

  const blurClass = blur ? "scale-110 blur-2xl" : "";

  return (
    <div>
      <div
        className="relative aspect-video overflow-hidden rounded-[24px] border border-[#242424] bg-[#0a0a0a]"
        onClick={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          const next = ((event.clientX - rect.left) / rect.width) * 100;
          setPos(Math.min(100, Math.max(0, next)));
        }}
      >
        <img
          src={detSrc}
          alt={blur ? `${detAlt}. Cadrul este încețoșat pentru protecția GDPR.` : detAlt}
          width={width}
          height={height}
          className={`absolute inset-0 h-full w-full object-cover ${blurClass}`}
        />
        <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
          <img
            src={rawSrc}
            alt={blur ? `${rawAlt}. Cadrul este încețoșat pentru protecția GDPR.` : rawAlt}
            width={width}
            height={height}
            className={`absolute inset-0 h-full w-full object-cover ${blurClass}`}
          />
        </div>
        <div className="pointer-events-none absolute inset-y-0 z-10 w-px bg-white" style={{ left: `${pos}%` }} />
        <div
          className="pointer-events-none absolute top-1/2 z-10 grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[#ffa0d1] text-black"
          style={{ left: `${pos}%` }}
          aria-hidden="true"
        >
          <span className="text-xs font-bold">↔</span>
        </div>
        <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-black/70 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-white">
          Original
        </span>
        <span className="pointer-events-none absolute top-3 right-3 rounded-full bg-black/70 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#bce7ff]">
          YOLO11x + ROI
        </span>
        {blur && (
          <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center">
            <span className="rounded-full border border-[#ffa0d1] bg-black/80 px-4 py-1.5 text-[12px] font-bold uppercase tracking-[0.12em] text-[#ffa0d1]">
              Privacy Blur · GDPR Art. 9.5
            </span>
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-col gap-3">
        <label className="block">
          <span className="mb-2 flex items-center justify-between text-xs text-white/60">
            <span>Compară cadrul</span>
            <span className="font-mono">{Math.round(pos)}%</span>
          </span>
          <input
            className="nibi-range focus-ring"
            type="range"
            min={0}
            max={100}
            value={pos}
            aria-valuetext={pos > 50 ? "Mai mult din cadrul original" : "Mai mult din detecție"}
            aria-label="Compară cadrul original cu detecția YOLO11x și ROI"
            onChange={(event) => setPos(Number(event.target.value))}
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="focus-ring rounded-full border border-[#242424] px-4 py-2 text-sm font-semibold text-white hover:border-[#ff93d9]"
            onClick={() => setPos(100)}
          >
            Cadru original
          </button>
          <button
            type="button"
            className="focus-ring rounded-full bg-[#ffa0d1] px-4 py-2 text-sm font-semibold text-black"
            onClick={() => setPos(0)}
          >
            Detecție YOLO11x + ROI
          </button>
        </div>
      </div>
    </div>
  );
}
