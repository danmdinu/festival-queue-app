import { FESTIVAL_DAY, NEXT_DAY, peakFor } from "../data/operations";
import type { Stand } from "../types";
import {
  balking,
  displayedWait,
  formatMin,
  formatNum,
  formatRon,
  isSeller,
  rollupProducts,
  serviceDiagnosis,
} from "./metrics";

export type DayAction = {
  id: string;
  eyebrow: string;
  title: string;
  detail: string;
  when: string;
};

export function nextDayActions(stands: Stand[]): DayAction[] {
  const sellers = stands.filter(isSeller);
  const demand = sellers
    .filter((stand) => serviceDiagnosis(stand).diagnosis === "demand")
    .sort((a, b) => displayedWait(b) - displayedWait(a));

  const staffing: DayAction[] = demand.slice(0, 1).map((stand) => {
    const peak = peakFor(stand.id);
    const speed = serviceDiagnosis(stand);
    return {
      id: `staff-${stand.id}`,
      eyebrow: "Personal și POS",
      title: `+1 POS și 2 oameni la ${stand.name}`,
      detail: `Azi coada a avut ${stand.live.queueCount} oameni și ${formatMin(displayedWait(stand))} așteptare, la ${formatNum(speed.seconds, 0)} sec/comandă. Cererea e mare: mâine adaugă terminalul doar în fereastra de vârf.`,
      when: `${NEXT_DAY} · ${peak.window} · ${peak.reason}`,
    };
  });

  const stock: DayAction[] = rollupProducts(stands)
    .slice(0, 2)
    .map((product) => {
      const host = [...product.stands].sort((a, b) => b.units15 - a.units15)[0];
      const peak = host ? peakFor(host.id) : { window: "18:00–21:00", reason: "vârful de vânzare" };
      const rate = product.units15 / 15;
      return {
        id: `stock-${product.name.toLowerCase().replace(/\s+/g, "-")}`,
        eyebrow: "Stoc pentru mâine",
        title: `Pregătește +30% ${product.name}`,
        detail: `Azi ${formatNum(product.unitsSold, 0)} bucăți, ${formatNum(rate, 1)}/min în ultimele 15 minute (${formatRon(product.revenueToday)} încasări simulate). Cel mai repede iese la ${host?.name ?? "bar"}.`,
        when: `${NEXT_DAY} · gata înainte de ${peak.window}`,
      };
    });

  const extraUnits = stands
    .filter((stand) => stand.capacity.open < stand.capacity.max && displayedWait(stand) >= 10)
    .sort((a, b) => displayedWait(b) - displayedWait(a))
    .slice(0, 2)
    .map((stand) => {
      const peak = peakFor(stand.id);
      const extra = stand.capacity.max - stand.capacity.open;
      return {
        id: `open-${stand.id}`,
        eyebrow: "Capacitate existentă",
        title: `Deschide ${extra} ${stand.capacity.unit} la ${stand.name}`,
        detail: `Azi au fost ${stand.capacity.open} / ${stand.capacity.max} ${stand.capacity.unit}, cu ${formatMin(displayedWait(stand))} așteptare. Unitățile există deja. Mâine le deschizi doar în fereastra de vârf.`,
        when: `${NEXT_DAY} · ${peak.window} · ${peak.reason}`,
      };
    });

  const shifts = stands
    .filter((stand) => stand.capacity.staff < stand.capacity.recommended && displayedWait(stand) >= 8)
    .sort((a, b) => b.capacity.recommended - b.capacity.staff - (a.capacity.recommended - a.capacity.staff))
    .slice(0, 2)
    .map((stand) => {
      const peak = peakFor(stand.id);
      const gap = stand.capacity.recommended - stand.capacity.staff;
      return {
        id: `shift-${stand.id}`,
        eyebrow: "Ture",
        title: `Pre-poziționează ${gap} oameni la ${stand.name}`,
        detail: `Acum sunt ${stand.capacity.staff} oameni, iar la vârf ar trebui ${stand.capacity.recommended}. Mută tura pe intervalul de vârf.`,
        when: `${NEXT_DAY} · ${peak.window} · ${peak.reason}`,
      };
    });

  return [...extraUnits, ...shifts, ...stock, ...staffing];
}

export function nextDayBrief(input: {
  stands: Stand[];
  appliedIds: string[];
  avgWait: number;
  balkPeoplePerHour: number;
  balkRonPerHour: number;
}): string {
  const actions = nextDayActions(input.stands);
  const applied = new Set(input.appliedIds);
  const congested = input.stands
    .map((stand) => ({ stand, loss: balking(stand) }))
    .filter((row) => row.loss.peoplePerHour >= 1)
    .sort((a, b) => b.loss.lostRonPerHour - a.loss.lostRonPerHour);

  const lines = [
    `# NIBIRU · ${FESTIVAL_DAY} · Final de zi → Plan ${NEXT_DAY}`,
    "",
    "Date demo simulate. Brief de acțiuni pentru ziua următoare a festivalului.",
    "",
    "## Azi, la final de zi",
    `- Așteptare medie: ${formatMin(input.avgWait)}`,
    `- Abandon coadă: ${formatNum(input.balkPeoplePerHour, 0)} oameni/oră`,
    `- Venit pierdut: ${formatRon(input.balkRonPerHour)}/oră`,
    "",
    "### Unde se pierde",
  ];

  if (congested.length === 0) {
    lines.push("- Nicio coadă nu trece pragul de abandon.");
  }
  for (const row of congested) {
    lines.push(
      `- ${row.stand.name}: ${formatNum(row.loss.peoplePerHour, 0)} oameni/oră · ${formatRon(row.loss.lostRonPerHour)}/oră`,
    );
  }

  lines.push("", `## Acțiuni pentru ${NEXT_DAY}`, "");
  if (actions.length === 0) lines.push("Nicio ajustare urgentă. Reia brief-ul după următorul vârf.");
  for (const action of actions) {
    const mark = applied.has(action.id) ? "x" : " ";
    lines.push(`- [${mark}] **${action.title}**`);
    lines.push(`  - ${action.when}`);
    lines.push(`  - ${action.detail}`);
    lines.push("");
  }
  lines.push("Bifele „Aplică pentru mâine” sunt decizia organizatorului pentru schimbul următor.");
  return lines.join("\n");
}
