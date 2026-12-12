import { corridorAlert, formatNum } from "../../lib/metrics";
import type { Stand } from "../../types";

export function SafetyBanner({ stands }: { stands: Stand[] }) {
  const risks = stands
    .map((stand) => ({ stand, corridor: corridorAlert(stand) }))
    .filter((row): row is { stand: Stand; corridor: string } => row.corridor != null)
    .sort((a, b) => b.stand.live.queueCount - a.stand.live.queueCount);

  if (risks.length === 0) return null;

  return (
    <section
      id="siguranta"
      role="alert"
      className="rounded-[24px] border border-[#ff6a6a]/70 bg-[#ff6a6a]/10 p-4 md:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#ffb4b4]">
          Alertă siguranță · densitate
        </p>
        <span className="rounded-full bg-[#ff6a6a] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-black">
          Securitate / Ops
        </span>
      </div>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-white/90">
        {risks.length === 1
          ? "O coadă a trecut densitatea critică și poate bloca un culoar de acces."
          : `${risks.length} cozi au trecut densitatea critică și pot bloca culoarele de acces.`}
      </p>
      <ul className="mt-3 grid gap-2">
        {risks.map(({ stand, corridor }) => (
          <li key={stand.id} className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
            <span>
              <span className="font-semibold">{stand.name}</span>
              <span className="text-white/60"> · {corridor}</span>
            </span>
            <span className="tabular-nums text-[#ffb4b4]">{formatNum(stand.live.queueCount, 0)} oameni</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
