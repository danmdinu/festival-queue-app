import { Logo } from "./Logo";

const links = [
  { href: "#benchmark", label: "Benchmark Live" },
  { href: "#yolo-vs-vlm", label: "YOLO vs. VLM" },
  { href: "#unghi", label: "Unghi & Multi-ROI" },
  { href: "#little", label: "Legea lui Little" },
  { href: "#gdpr", label: "GDPR Edge" },
];

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-[#242424] bg-black/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 md:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <a href="#top" className="focus-ring flex items-center gap-2.5 rounded-full text-white">
            <Logo className="size-9 text-[#ffa0d1]" />
            <span>
              <span className="block font-display text-[18px] font-extrabold leading-none tracking-[0.18em]">
                NIBIRU
              </span>
              <span className="mt-1 block text-[11px] uppercase tracking-[0.16em] text-white/55">
                SlowNib · Motor tehnic
              </span>
            </span>
          </a>
          <div className="ml-auto flex items-center gap-2 rounded-full border border-[#242424] bg-[#111] px-3 py-1.5">
            <span className="live-dot size-1.5 rounded-full bg-[#74ca3b]" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/80">
              HACKSTAGE.AI
            </span>
          </div>
        </div>
        <nav aria-label="Secțiuni" className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto pb-1">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="focus-ring shrink-0 rounded-full border border-[#242424] px-3 py-1.5 text-[12px] font-semibold text-white/80 hover:border-[#ff93d9] hover:text-white"
            >
              {link.label}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}
