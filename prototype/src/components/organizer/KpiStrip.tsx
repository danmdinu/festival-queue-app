import type { Totals } from "../../lib/metrics";
import { formatMin, formatNum, formatRon } from "../../lib/metrics";

export function KpiStrip({ totals, essential = false }: { totals: Totals; essential?: boolean }) {
  const pickedShare = totals.placed > 0 ? Math.round((totals.picked / totals.placed) * 100) : 0;

  return (
    <section className={`grid gap-3 ${essential ? "sm:grid-cols-3" : "sm:grid-cols-2 xl:grid-cols-5"}`}>
      {!essential && (
      <article className="rounded-[24px] border border-[#242424] bg-[#111] p-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/50">Oameni în cozi</p>
        <p className="mt-2 font-display text-4xl font-extrabold tabular-nums">{formatNum(totals.people, 0)}</p>
        <p className="mt-1 text-xs text-white/45">suma L pe toate standurile</p>
      </article>
      )}
      <article className="rounded-[24px] border border-[#ffa0d1]/50 bg-[#111] p-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#ffa4d7]">Timp de așteptare general</p>
        <p className="mt-2 font-display text-4xl font-extrabold tabular-nums">{formatMin(totals.avgWait)}</p>
        <p className="mt-1 text-xs text-white/45">medie pe toate locațiile · W = L / λ</p>
      </article>
      {!essential && (
      <article className="rounded-[24px] border border-[#242424] bg-[#111] p-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/50">Comenzi date vs. preluate</p>
        <p className="mt-2 font-display text-3xl font-extrabold tabular-nums">
          {formatNum(totals.placed, 0)}
          <span className="text-white/35"> / </span>
          {formatNum(totals.picked, 0)}
        </p>
        <p className="mt-1 text-xs text-white/45">ultimele 15 min · mâncare și baruri</p>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#242424]">
          <div className="h-full rounded-full bg-[#ffa0d1]" style={{ width: `${pickedShare}%` }} />
        </div>
      </article>
      )}
      <article className="rounded-[24px] border border-[#74ca3b]/40 bg-[#111] p-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#74ca3b]">Venit total live</p>
        <p className="mt-2 font-display text-3xl font-extrabold tabular-nums text-[#74ca3b]">{formatRon(totals.revenue)}</p>
        <p className="mt-1 text-xs text-white/45">doar Food + Bar</p>
      </article>
      <article className="rounded-[24px] border border-[#ff6a6a]/40 bg-[#111] p-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#ffb4b4]">Pierderi estimate / oră</p>
        <p className="mt-2 font-display text-3xl font-extrabold tabular-nums text-[#ff6a6a]">{formatRon(totals.balkRonPerHour)}</p>
        <p className="mt-1 text-xs text-white/45">{formatNum(totals.balkPeoplePerHour, 0)} oameni care pleacă din coadă</p>
      </article>
    </section>
  );
}
