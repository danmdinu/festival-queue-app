import { useState } from "react";

const FEEDS = [
  {
    id: "camera-trenta-left",
    standId: "trenta-pizza-hackstage-left",
    original: "/hackstage-pizza-queue.jpg",
    annotated: "/det_hackstage_trenta_pizza.jpg",
    title: "Trenta Pizza — coada stânga",
    alt: "Coada din stânga la Trenta Pizza, captură reală de la Hackstage",
    altAnnotated: "Aceeași coadă din stânga, cu bounding box-uri YOLO11x și poligonul ROI",
    benchmark: "YOLO11x tiled+ROI · raw 27 × 2,6 → 70 · 35 min",
  },
  {
    id: "camera-trenta-right",
    standId: "trenta-pizza-hackstage-right",
    original: "/hackstage-entry-queue.jpg",
    annotated: "/det_hackstage_entry_queue.jpg",
    title: "Trenta Pizza — coada dreapta",
    alt: "Coada din dreapta la Trenta Pizza, captură reală de la Hackstage",
    altAnnotated: "Aceeași coadă din dreapta, cu bounding box-uri YOLO11x și poligonul ROI",
    benchmark: "YOLO11x tiled+ROI · raw 17 × 2,9 → 49 · 24,5 min",
  },
] as const;

function CameraCard({ feed }: { feed: (typeof FEEDS)[number] }) {
  const [annotated, setAnnotated] = useState(false);

  return (
    <figure id={feed.id} className="scroll-mt-28 overflow-hidden rounded-[24px] border border-[#242424] bg-[#0a0a0a]">
      <div className="relative h-60 bg-black sm:h-64">
        <img
          src={annotated ? feed.annotated : feed.original}
          alt={annotated ? feed.altAnnotated : feed.alt}
          className="h-full w-full object-contain"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black via-transparent to-black/25" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-black/70 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white">
            <span className="live-dot size-1.5 rounded-full bg-[#ff6a6a]" />
            Live
          </span>
          <span className="rounded-full border border-[#bce7ff]/50 bg-black/70 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#bce7ff]">
            Captură reală · Hackstage
          </span>
        </div>
        <div className="absolute right-3 top-3 flex rounded-full border border-white/15 bg-black/75 p-0.5 text-[10px] font-semibold uppercase tracking-[0.08em]">
          <button
            type="button"
            className={`focus-ring rounded-full px-2.5 py-1 ${annotated ? "text-white/70" : "bg-[#ffa0d1] text-black"}`}
            aria-pressed={!annotated}
            onClick={() => setAnnotated(false)}
          >
            Original
          </button>
          <button
            type="button"
            className={`focus-ring rounded-full px-2.5 py-1 ${annotated ? "bg-[#ffa0d1] text-black" : "text-white/70"}`}
            aria-pressed={annotated}
            onClick={() => setAnnotated(true)}
          >
            YOLO + ROI
          </button>
        </div>
        <figcaption className="absolute inset-x-0 bottom-0 p-3">
          <p className="font-display text-[13px] font-extrabold uppercase leading-snug tracking-[0.04em] text-white sm:text-sm">
            {feed.title}
          </p>
          <p className="mt-1 text-[11px] text-white/75">{feed.benchmark}</p>
        </figcaption>
      </div>
    </figure>
  );
}

export function CameraFeeds() {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {FEEDS.map((feed) => (
        <CameraCard key={feed.id} feed={feed} />
      ))}
    </div>
  );
}

const THUMBS = {
  "trenta-left": {
    href: "#camera-trenta-left",
    src: "/hackstage-pizza-queue.jpg",
    title: "Trenta Pizza — coada stânga",
  },
  "trenta-right": {
    href: "#camera-trenta-right",
    src: "/hackstage-entry-queue.jpg",
    title: "Trenta Pizza — coada dreapta",
  },
} as const;

export function CameraThumb({ kind }: { kind: keyof typeof THUMBS }) {
  const thumb = THUMBS[kind];
  return (
    <a href={thumb.href} className="focus-ring mt-3 flex items-center gap-3 rounded-[20px] border border-[#242424] bg-[#0a0a0a] p-2">
      <img src={thumb.src} alt="" className="h-14 w-24 shrink-0 rounded-xl object-cover" />
      <span className="min-w-0">
        <span className="block text-[12px] font-semibold leading-snug text-white">{thumb.title}</span>
        <span className="mt-1 inline-flex rounded-full border border-[#bce7ff]/40 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-[#bce7ff]">
          Captură reală · Hackstage
        </span>
      </span>
    </a>
  );
}
