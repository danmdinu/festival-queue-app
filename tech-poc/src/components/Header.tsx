import { Logo } from "./Logo";

const links = [
  { href: "#solutie", label: "Cum funcționează" },
  { href: "#exemple", label: "Exemple reale" },
  { href: "#cazuri", label: "Situații dificile" },
];

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-[#242424] bg-black/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5 md:px-6">
        <a href="#top" className="focus-ring flex items-center gap-2 text-white">
          <Logo className="size-8 text-[#ffa0d1]" />
          <span className="font-display text-[16px] font-extrabold tracking-[0.16em]">NIBIRU</span>
        </a>
        <nav aria-label="Secțiuni" className="no-scrollbar flex gap-1 overflow-x-auto">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="focus-ring shrink-0 rounded-full px-3 py-1 text-[12px] font-semibold text-white/75 hover:text-white"
            >
              {link.label}
            </a>
          ))}
        </nav>
        <span className="ml-auto hidden items-center gap-2 rounded-full border border-[#242424] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/70 sm:inline-flex">
          <span className="live-dot size-1.5 rounded-full bg-[#74ca3b]" />
          HACKSTAGE.AI
        </span>
      </div>
    </header>
  );
}
