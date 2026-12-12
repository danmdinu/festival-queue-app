import { minutesLeft, STAGE_SETS } from "../../data/operations";
import { useNow } from "../../lib/useNow";

function label(minutes: number): string {
  if (minutes <= 0) return "chiar acum";
  if (minutes < 1) return "<1 min";
  return `~${Math.round(minutes)} min`;
}

export function StageTimeline({ startedAt }: { startedAt: number }) {
  const now = useNow();
  const sets = STAGE_SETS.map((set) => ({ ...set, left: minutesLeft(set.endsInMin, startedAt, now) })).sort(
    (a, b) => a.left - b.left,
  );

  return (
    <section id="predictie-val" className="rounded-[24px] border border-[#242424] bg-[#111] p-4 md:p-5">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#c1a5fc]">Corelare cu programul scenelor</p>
          <h2 className="mt-1 font-display text-xl font-extrabold uppercase tracking-wide">Predicție de val</h2>
        </div>
        <p className="max-w-md text-xs leading-relaxed text-white/50">
          Când se termină un set, lumea pleacă spre barurile și food court-ul de lângă scenă. Pregătește oameni și stoc înainte de vârf.
        </p>
      </div>
      <ol className="grid gap-3 md:grid-cols-3">
        {sets.map((set, index) => (
          <li
            key={set.id}
            className={`rounded-[20px] border p-3 ${index === 0 ? "border-[#ffa0d1]/70 bg-[#ffa0d1]/10" : "border-[#242424] bg-[#0a0a0a]"}`}
          >
            <p className="font-display text-2xl font-extrabold tabular-nums text-[#ffa4d7]">{label(set.left)}</p>
            <p className="mt-2 text-[11px] font-bold uppercase tracking-[0.12em] text-white/45">{set.stage}</p>
            <p className="mt-1 text-sm font-semibold">{set.title}</p>
            <p className="mt-2 text-xs leading-relaxed text-white/65">Val spre {set.rush}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
