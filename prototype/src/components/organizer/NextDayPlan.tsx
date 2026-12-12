import { useState } from "react";
import { FESTIVAL_DAY, NEXT_DAY } from "../../data/operations";
import { nextDayActions, nextDayBrief } from "../../lib/dayPlan";
import { balking, formatMin, formatNum, formatRon, totals } from "../../lib/metrics";
import { useStore } from "../../state/store";

export function NextDayPlan() {
  const { state, toggleAction } = useStore();
  const [copied, setCopied] = useState(false);
  const kpi = totals(state.stands);
  const actions = nextDayActions(state.stands);
  const losses = state.stands
    .map((stand) => ({ stand, loss: balking(stand) }))
    .filter((row) => row.loss.peoplePerHour >= 1)
    .sort((a, b) => b.loss.lostRonPerHour - a.loss.lostRonPerHour || b.loss.peoplePerHour - a.loss.peoplePerHour);
  const brief = nextDayBrief({
    stands: state.stands,
    appliedIds: state.appliedActionIds,
    avgWait: kpi.avgWait,
    balkPeoplePerHour: kpi.balkPeoplePerHour,
    balkRonPerHour: kpi.balkRonPerHour,
  });

  async function copyBrief() {
    try {
      await navigator.clipboard.writeText(brief);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  function downloadBrief() {
    const blob = new Blob([brief], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "nibiru-plan-ziua-2.md";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section id="decizii-final-de-zi" className="rounded-[24px] border border-[#242424] bg-[#111] p-4 md:p-5">
      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#c1a5fc]">Decizii final de zi</p>
      <h2 className="mt-1 font-display text-2xl font-extrabold uppercase tracking-wide md:text-3xl">
        Acțiuni pentru ziua următoare
      </h2>
      <p className="mt-2 text-sm font-semibold text-[#ffa4d7]">
        {FESTIVAL_DAY} · Final de zi → Plan {NEXT_DAY}
      </p>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/60">
        Ajustări pentru mâine, în timpul festivalului. Așteptarea de azi e {formatMin(kpi.avgWait)}. Abandonul estimat e{" "}
        {formatNum(kpi.balkPeoplePerHour, 0)} oameni/oră, adică {formatRon(kpi.balkRonPerHour)}/oră.
      </p>

      {losses.length > 0 && (
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {losses.map(({ stand, loss }) => (
            <li key={stand.id} className="rounded-[20px] border border-[#242424] bg-[#0a0a0a] px-3 py-2 text-sm">
              <span className="font-semibold">{stand.name}</span>
              <span className="mt-1 block text-xs text-white/55">
                {formatNum(loss.peoplePerHour, 0)} oameni/oră
                {loss.lostRonPerHour > 0 ? ` · ${formatRon(loss.lostRonPerHour)}/oră` : ""}
              </span>
            </li>
          ))}
        </ul>
      )}

      <ul className="mt-4 grid gap-3">
        {actions.map((action) => {
          const checked = state.appliedActionIds.includes(action.id);
          return (
            <li key={action.id}>
              <label
                className={`flex cursor-pointer gap-3 rounded-[20px] border p-3 ${
                  checked ? "border-[#74ca3b]/60 bg-[#74ca3b]/10" : "border-[#242424] bg-[#0a0a0a]"
                }`}
              >
                <input
                  type="checkbox"
                  className="mt-1 size-4 accent-[#ffa0d1]"
                  checked={checked}
                  onChange={() => toggleAction(action.id)}
                />
                <span>
                  <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#ffa4d7]">Aplică pentru mâine</span>
                  <span className="mt-1 block text-[11px] font-bold uppercase tracking-[0.12em] text-white/40">{action.eyebrow}</span>
                  <span className="mt-1 block font-semibold">{action.title}</span>
                  <span className="mt-1 block text-xs text-[#ddbb63]">{action.when}</span>
                  <span className="mt-1 block text-sm leading-relaxed text-white/65">{action.detail}</span>
                  {checked && <span className="mt-2 block text-xs text-[#74ca3b]">Inclus în planul de mâine</span>}
                </span>
              </label>
            </li>
          );
        })}
      </ul>

      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="focus-ring rounded-full bg-[#ffa0d1] px-4 py-2 text-sm font-semibold text-black" onClick={() => void copyBrief()}>
          {copied ? "Brief copiat" : "Copiază brief-ul"}
        </button>
        <button
          type="button"
          className="focus-ring rounded-full border border-[#242424] px-4 py-2 text-sm font-semibold"
          onClick={downloadBrief}
        >
          Descarcă brief-ul
        </button>
      </div>
    </section>
  );
}
