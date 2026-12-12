import type { ReactNode } from "react";
import { statusColor, statusHint, statusLabel, type StatusName } from "../lib/format";

export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="font-display text-[13px] font-bold uppercase tracking-[0.12em] text-[#ffa0d1]">{children}</p>
  );
}

export function Section({
  id,
  children,
  className = "",
}: {
  id?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={`section-anchor mx-auto w-full max-w-7xl px-4 py-14 md:px-6 md:py-20 ${className}`}>
      {children}
    </section>
  );
}

export function Pill({
  active,
  onClick,
  children,
}: {
  active?: boolean;
  onClick?: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`focus-ring shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${
        active ? "bg-[#ffa0d1] text-black" : "border border-[#242424] text-white/80 hover:border-[#ff93d9]"
      }`}
    >
      {children}
    </button>
  );
}

export function StatusBadge({ status }: { status: StatusName }) {
  const color = statusColor[status];
  return (
    <span
      className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-[0.12em]"
      style={{ borderColor: color, color }}
    >
      <span className="size-1.5 rounded-full" style={{ background: color }} />
      {statusLabel[status]} · {statusHint[status]}
    </span>
  );
}
