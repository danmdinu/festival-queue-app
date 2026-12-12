import { FESTIVAL_HOURS, hourlyWait, peakSlots } from "../../lib/hours";
import { displayedWait, formatMin, queuePill } from "../../lib/metrics";
import type { Stand } from "../../types";
import { NextDayPlan } from "./NextDayPlan";

function heat(minutes: number): string {
  if (minutes >= 12) return "#ff6a6a";
  if (minutes >= 6) return "#ddbb63";
  return "#74ca3b";
}

export function DaySummaryTab({ stands }: { stands: Stand[] }) {
  const under = stands
    .filter((stand) => stand.capacity.open < stand.capacity.max && peakSlots(stand)[0].avg >= 10)
    .sort((a, b) => peakSlots(b)[0].avg - peakSlots(a)[0].avg);

  return (
    <section className="grid gap-4">
      <article className="rounded-[24px] border border-[#242424] bg-[#111] p-4 md:p-5">
        <h2 className="font-display text-xl font-extrabold uppercase tracking-wide">Sumar al zilei</h2>
        <p className="mt-1 text-sm text-white/55">Așteptare medie și maximă pe fiecare punct, de la 16:00 la 02:00. Date demo simulate.</p>
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-[760px] border-separate border-spacing-0 text-left text-[11px]">
            <thead>
              <tr>
                <th className="sticky left-0 bg-[#111] px-2 py-2 font-semibold text-white/50">Punct</th>
                {FESTIVAL_HOURS.map((hour) => (
                  <th key={hour} className="px-1 py-2 font-semibold text-white/40">
                    {hour.slice(0, 2)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {stands.map((stand) => (
                <tr key={stand.id}>
                  <th className="sticky left-0 bg-[#111] px-2 py-1 text-left font-medium">
                    <span className="block max-w-40 truncate">{stand.name}</span>
                    <span className="text-[10px] font-normal uppercase tracking-[0.08em] text-[#c1a5fc]">{queuePill(stand)}</span>
                  </th>
                  {hourlyWait(stand).map((slot) => (
                    <td key={slot.hour} className="px-1 py-1">
                      <span className="block tabular-nums" style={{ color: heat(slot.avg) }}>
                        {slot.avg.toFixed(0)}
                      </span>
                      <span className="block tabular-nums text-white/35">{slot.max.toFixed(0)}</span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[11px] text-white/40">Sus: medie în minute. Jos, mai șters: maximul orei.</p>
      </article>

      <article className="rounded-[24px] border border-[#242424] bg-[#111] p-4 md:p-5">
        <h2 className="font-display text-xl font-extrabold uppercase tracking-wide">Ore de vârf subdimensionate</h2>
        <ul className="mt-3 grid gap-2 md:grid-cols-2">
          {under.map((stand) => {
            const peaks = peakSlots(stand);
            return (
              <li key={stand.id} className="rounded-[20px] border border-[#ff6a6a]/30 bg-[#ff6a6a]/10 px-3 py-3 text-sm">
                <span className="font-semibold">{stand.name}</span>
                <span className="mt-1 block text-white/70">
                  Vârf {peaks.map((slot) => slot.hour).join(" și ")} · max {formatMin(peaks[0].max)}. Acum{" "}
                  {formatMin(displayedWait(stand))}.
                </span>
              </li>
            );
          })}
        </ul>
      </article>

      <div className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-[24px] border border-[#242424] bg-[#111] p-4">
          <h2 className="font-display text-lg font-extrabold uppercase tracking-wide">Deschis față de posibil</h2>
          <ul className="mt-3 grid gap-2">
            {stands.map((stand) => (
              <li key={stand.id} className="flex items-center justify-between gap-3 text-sm">
                <span className="min-w-0 truncate">{stand.name}</span>
                <span className={`shrink-0 tabular-nums ${stand.capacity.open < stand.capacity.max ? "text-[#ddbb63]" : "text-[#74ca3b]"}`}>
                  {stand.capacity.open} / {stand.capacity.max} {stand.capacity.unit} deschise
                </span>
              </li>
            ))}
          </ul>
        </article>
        <article className="rounded-[24px] border border-[#242424] bg-[#111] p-4">
          <h2 className="font-display text-lg font-extrabold uppercase tracking-wide">Staff pe punct</h2>
          <ul className="mt-3 grid gap-2">
            {stands.map((stand) => (
              <li key={stand.id} className="flex items-center justify-between gap-3 text-sm">
                <span className="min-w-0 truncate">{stand.name}</span>
                <span className={`shrink-0 tabular-nums ${stand.capacity.staff < stand.capacity.recommended ? "text-[#ffb4b4]" : "text-[#74ca3b]"}`}>
                  {stand.capacity.staff} acum · {stand.capacity.recommended} la vârf
                </span>
              </li>
            ))}
          </ul>
        </article>
      </div>

      <NextDayPlan />
    </section>
  );
}
