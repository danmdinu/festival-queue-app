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
  const slow = sellers
    .filter((stand) => serviceDiagnosis(stand).diagnosis === "slow")
    .sort((a, b) => serviceDiagnosis(b).seconds - serviceDiagnosis(a).seconds);

  const staffing: DayAction[] = demand.slice(0, 2).map((stand) => {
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

  const coaching: DayAction[] = slow.slice(0, 1).map((stand) => {
    const peak = peakFor(stand.id);
    const speed = serviceDiagnosis(stand);
    return {
      id: `crew-${stand.id}`,
      eyebrow: "Echipă vendor",
      title: `Verifică echipa la ${stand.name}`,
      detail: `Servirea e lentă: ${formatNum(speed.seconds, 0)} sec/comandă, cu ${stand.live.queueCount} oameni în coadă. Mâine treci pe la stand înainte de vârf și confirmă că fereastra și POS-ul țin ritmul.`,
      when: `${NEXT_DAY} · înainte de ${peak.window}`,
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
        detail: `Azi ${formatNum(product.unitsSold, 0)} bucăți, ${formatNum(rate, 1)}/min în ultimele 15 minute (${formatRon(product.revenueToday)}, scenariu simulat). Cel mai repede iese la ${host?.name ?? "bar"}.`,
        when: `${NEXT_DAY} · gata înainte de ${peak.window}`,
      };
    });

  return [...staffing, ...coaching, ...stock];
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
    "Scenarii simulate la 4 momente din festival. Logica de decizie e funcțională; datele vin din camere și POS în pilot.",
    "",
    "## Azi, la final de zi",
    `- Așteptare medie: ${formatMin(input.avgWait)}`,
    `- Abandon coadă: ${formatNum(input.balkPeoplePerHour, 0)} oameni/oră`,
    `- Venit pierdut estimat: ${formatRon(input.balkRonPerHour)}/oră (scenariu simulat)`,
    "",
    "### Unde se pierde",
  ];

  if (congested.length === 0) {
    lines.push("- Nicio coadă nu trece pragul de abandon.");
  }
  for (const row of congested) {
    lines.push(
      `- ${row.stand.name}: ${formatNum(row.loss.peoplePerHour, 0)} oameni/oră · ${formatRon(row.loss.lostRonPerHour)}/oră (scenariu simulat)`,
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
