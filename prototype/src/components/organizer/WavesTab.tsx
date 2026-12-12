import { minutesLeft, STAGE_SETS } from "../../data/operations";
import { busiestHour, hourlyWait, peakSlots } from "../../lib/hours";
import { detailPane, displayedWait, formatMin, queuePill } from "../../lib/metrics";
import { useNow } from "../../lib/useNow";
import type { Stand } from "../../types";
import { SafetyBanner } from "./SafetyBanner";
import { StageTimeline } from "./StageTimeline";

export function WavesTab({ stands, startedAt }: { stands: Stand[]; startedAt: number }) {
  const now = useNow();
  const peak = busiestHour(stands);
  const groups = [
    { id: "intrari", label: "Intrări" },
    { id: "food", label: "Food" },
    { id: "bar", label: "Bar" },
    { id: "utilitati", label: "Utilități" },
  ] as const;

  return (
    <section className="grid gap-4">
      <SafetyBanner stands={stands} />
      <StageTimeline startedAt={startedAt} />
      <article className="rounded-[24px] border border-[#242424] bg-[#111] p-4 md:p-5">
        <h2 className="font-display text-xl font-extrabold uppercase tracking-wide">Densitate acum, înainte de val</h2>
        <ul className="mt-4 grid gap-3">
          {[...stands]
            .sort((a, b) => displayedWait(b) - displayedWait(a))
            .slice(0, 6)
            .map((stand) => (
              <li key={stand.id}>
                <div className="mb-1 flex items-center justify-between gap-3 text-sm">
                  <span>
                    <span className="mr-2 rounded-full border border-[#c1a5fc]/40 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#c1a5fc]">
                      {queuePill(stand)}
                    </span>
                    {stand.name}
                  </span>
                  <span className="tabular-nums text-white/70">
                    {stand.live.queueCount} oameni · {formatMin(displayedWait(stand))}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[#242424]">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.min(100, (displayedWait(stand) / 20) * 100)}%`,
                      background: displayedWait(stand) >= 12 ? "#ff6a6a" : displayedWait(stand) >= 6 ? "#ddbb63" : "#74ca3b",
                    }}
                  />
                </div>
              </li>
            ))}
        </ul>
      </article>
      <article className="rounded-[24px] border border-[#242424] bg-[#111] p-4 md:p-5">
        <h2 className="font-display text-xl font-extrabold uppercase tracking-wide">Valuri pe ore</h2>
        <p className="mt-1 text-sm text-white/55">
          Ora cea mai grea pe tot festivalul: <span className="font-semibold text-white">{peak.hour}</span>, așteptare medie{" "}
          {formatMin(peak.avg)}.
        </p>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {groups.map((group) => {
            const rows = stands.filter((stand) => detailPane(stand) === group.id);
            const hottest = rows
              .map((stand) => ({ stand, slot: [...hourlyWait(stand)].sort((a, b) => b.avg - a.avg)[0] }))
              .sort((a, b) => b.slot.avg - a.slot.avg)[0];
            return (
              <div key={group.id} className="rounded-[20px] border border-[#242424] bg-[#0a0a0a] p-3">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#c1a5fc]">{group.label}</p>
                {hottest ? (
                  <p className="mt-2 text-sm leading-relaxed">
                    Vârf la {hottest.slot.hour}: {hottest.stand.name}, până la {formatMin(hottest.slot.max)}. Acum{" "}
                    {hottest.stand.live.queueCount} oameni, {formatMin(displayedWait(hottest.stand))}.
                  </p>
                ) : (
                  <p className="mt-2 text-sm text-white/50">Niciun punct în categorie.</p>
                )}
              </div>
            );
          })}
        </div>
      </article>
      <article className="rounded-[24px] border border-[#242424] bg-[#111] p-4 md:p-5">
        <h2 className="font-display text-xl font-extrabold uppercase tracking-wide">Înainte să lovească valul</h2>
        <ul className="mt-3 grid gap-2">
          {STAGE_SETS.map((set) => {
            const left = minutesLeft(set.endsInMin, startedAt, now);
            const when = left <= 0 ? "chiar acum" : `în ~${Math.max(1, Math.round(left))} min`;
            return (
              <li key={set.id} className="rounded-[20px] border border-[#242424] bg-[#0a0a0a] px-3 py-3 text-sm">
                <span className="font-semibold">
                  {set.stage} · {set.title}
                </span>{" "}
                se termină {when}. Deschide casele și porțile deja existente și mută staff-ul spre {set.rush} înainte de val, nu după.
              </li>
            );
          })}
          {stands
            .filter((stand) => stand.capacity.open < stand.capacity.max && displayedWait(stand) >= 12)
            .slice(0, 3)
            .map((stand) => (
              <li key={stand.id} className="rounded-[20px] border border-[#ffa0d1]/30 px-3 py-3 text-sm">
                <span className="mr-2 rounded-full border border-[#c1a5fc]/40 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#c1a5fc]">
                  {queuePill(stand)}
                </span>
                La {stand.name} sunt {stand.capacity.open} / {stand.capacity.max} {stand.capacity.unit}. Deschide diferența înainte de {peakSlots(stand)[0]?.hour ?? "vârf"}.
              </li>
            ))}
        </ul>
      </article>
    </section>
  );
}
