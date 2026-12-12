const FEEDS = [
  {
    id: "camera-pizza",
    src: "/hackstage-pizza-queue.jpg",
    title: "Live Camera Feed · Coadă Pizza (Hackstage)",
    alt: "Coadă la pizza, captură reală din hackathonul Hackstage",
  },
  {
    id: "camera-entry",
    src: "/hackstage-entry-queue.jpg",
    title: "Intrare Principală · Captură reală Hackstage",
    alt: "Coadă în holul de acces, captură reală de la intrarea Hackstage",
  },
] as const;

export function CameraFeeds() {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {FEEDS.map((feed) => (
        <figure key={feed.id} id={feed.id} className="scroll-mt-28 overflow-hidden rounded-[24px] border border-[#242424] bg-[#0a0a0a]">
          <div className="relative h-52 sm:h-56">
            <img src={feed.src} alt={feed.alt} className="h-full w-full object-cover" />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black via-black/15 to-black/35" />
            <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/70 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white">
                <span className="live-dot size-1.5 rounded-full bg-[#ff6a6a]" />
                Live
              </span>
              <span className="rounded-full border border-[#bce7ff]/50 bg-black/70 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#bce7ff]">
                Captură reală · Hackstage
              </span>
            </div>
            <figcaption className="absolute inset-x-0 bottom-0 p-3">
              <p className="font-display text-[13px] font-extrabold uppercase leading-snug tracking-[0.04em] text-white sm:text-sm">
                {feed.title}
              </p>
            </figcaption>
          </div>
        </figure>
      ))}
    </div>
  );
}

const THUMBS = {
  pizza: {
    href: "#camera-pizza",
    src: "/hackstage-pizza-queue.jpg",
    title: "Live Camera Feed · Coadă Pizza (Hackstage)",
  },
  entry: {
    href: "#camera-entry",
    src: "/hackstage-entry-queue.jpg",
    title: "Intrare Principală · Captură reală Hackstage",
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
