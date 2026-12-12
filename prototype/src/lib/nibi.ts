import { minutesLeft, NEXT_DAY, STAGE_SETS } from "../data/operations";
import type { Stand } from "../types";
import { nextDayActions } from "./dayPlan";
import {
  balking,
  corridorAlert,
  displayedWait,
  formatMin,
  formatNum,
  formatRon,
  isSeller,
  norm,
  ordersPerMin,
  rollupProducts,
  sensorStatus,
  serviceDiagnosis,
  totals,
} from "./metrics";

export const NIBI_CHIPS = [
  "Unde pierd cei mai mulți bani acum?",
  "Ce fac înainte de valul de la Main Stage?",
  "Care vendor servește cel mai lent?",
  "Ce schimbări fac pentru mâine?",
  "Ce produse se vând cel mai repede?",
] as const;

export type NibiAction = { kind: "plan"; actionId: string } | { kind: "camera"; standId: string };

export type NibiReply = {
  title: string;
  body: string;
  bullets: string[];
  actions: NibiAction[];
};

export type NibiContext = {
  stands: Stand[];
  showStartedAt: number;
  now: number;
  appliedActionIds: string[];
};

export type NibiDecision = {
  headline: string;
  detail: string;
  standId: string;
  planActionId: string | null;
};

function has(text: string, words: string[]): boolean {
  return words.some((word) => text.includes(word));
}

function planIdFor(stands: Stand[], standId: string): string | null {
  const id = nextDayActions(stands).find((action) => action.id === `staff-${standId}` || action.id === `crew-${standId}`);
  return id?.id ?? null;
}

function moneyRows(stands: Stand[]) {
  return stands
    .map((stand) => ({ stand, loss: balking(stand) }))
    .filter((row) => row.loss.peoplePerHour >= 1)
    .sort((a, b) => b.loss.lostRonPerHour - a.loss.lostRonPerHour || b.loss.peoplePerHour - a.loss.peoplePerHour);
}

function waveLine(ctx: NibiContext): string {
  const headliner = STAGE_SETS.find((set) => set.id === "main-headliner");
  if (!headliner) return "";
  const left = minutesLeft(headliner.endsInMin, ctx.showStartedAt, ctx.now);
  const when = left <= 0 ? "chiar acum" : left < 1 ? "în mai puțin de un minut" : `în ~${Math.round(left)} min`;
  return `Headliner-ul de pe Main Stage se termină ${when}. Valul merge spre ${headliner.rush}.`;
}

export function nibiDecision(ctx: NibiContext): NibiDecision | null {
  const top = moneyRows(ctx.stands)[0];
  if (!top) return null;
  const speed = serviceDiagnosis(top.stand);
  const corridor = corridorAlert(top.stand);
  const wait = displayedWait(top.stand);
  const why =
    speed.diagnosis === "slow"
      ? `Servirea e lentă, ${formatNum(speed.seconds, 0)} sec/comandă. Verifică echipa, nu doar coada.`
      : speed.diagnosis === "demand"
        ? `Servirea ține pasul (${formatNum(speed.seconds, 0)} sec/comandă). Lipsește un POS, nu ritmul echipei.`
        : `${formatNum(speed.seconds, 0)} sec/comandă.`;
  return {
    headline: `${top.stand.name} pierde ${formatRon(top.loss.lostRonPerHour)}/oră`,
    detail: `${top.stand.live.queueCount} oameni în coadă, ${formatMin(wait)}. ${formatNum(top.loss.peoplePerHour, 0)} oameni/oră pleacă. ${why}${
      corridor ? ` Coada blochează ${corridor}.` : ""
    } ${waveLine(ctx)}`,
    standId: top.stand.id,
    planActionId: planIdFor(ctx.stands, top.stand.id),
  };
}

function moneyReply(ctx: NibiContext): NibiReply {
  const rows = moneyRows(ctx.stands);
  const top = rows[0];
  if (!top) {
    return {
      title: "Nicio coadă nu pierde bani acum",
      body: "Abandonul e sub prag pe toate standurile. Urmărește din nou când o așteptare trece de 10 minute.",
      bullets: [],
      actions: [],
    };
  }
  return {
    title: `Cei mai mulți bani se pierd la ${top.stand.name}`,
    body: `${formatRon(top.loss.lostRonPerHour)}/oră, din ${formatNum(top.loss.peoplePerHour, 0)} oameni care pleacă. ${waveLine(ctx)}`,
    bullets: rows.slice(0, 3).map((row) => {
      const corridor = corridorAlert(row.stand);
      return `${row.stand.name}: ${formatRon(row.loss.lostRonPerHour)}/oră · ${formatNum(row.loss.peoplePerHour, 0)} oameni/oră · ${formatMin(displayedWait(row.stand))}${corridor ? ` · blochează ${corridor}` : ""}`;
    }),
    actions: [
      ...(planIdFor(ctx.stands, top.stand.id) ? [{ kind: "plan" as const, actionId: planIdFor(ctx.stands, top.stand.id)! }] : []),
      { kind: "camera", standId: top.stand.id },
    ],
  };
}

function stageReply(ctx: NibiContext): NibiReply {
  const sets = [...STAGE_SETS].sort(
    (a, b) => minutesLeft(a.endsInMin, ctx.showStartedAt, ctx.now) - minutesLeft(b.endsInMin, ctx.showStartedAt, ctx.now),
  );
  const main = ctx.stands.find((stand) => stand.id === "main-stage-bar");
  const loss = main ? balking(main) : null;
  const bullets = sets.map((set) => {
    const left = minutesLeft(set.endsInMin, ctx.showStartedAt, ctx.now);
    const when = left <= 0 ? "chiar acum" : `~${Math.max(1, Math.round(left))} min`;
    return `${set.stage} · ${set.title} se termină în ${when} → val spre ${set.rush}`;
  });
  return {
    title: "Înainte de valul de la Main Stage",
    body: main
      ? `Pune +1 POS și 2 oameni la ${main.name} înainte să se termine headliner-ul. Acum sunt ${main.live.queueCount} oameni și ${formatMin(displayedWait(main))}${loss ? `, cu ${formatRon(loss.lostRonPerHour)}/oră deja pierduți` : ""}. Berea draft e produsul care se va goli primul.`
      : waveLine(ctx),
    bullets,
    actions: main
      ? [
          ...(planIdFor(ctx.stands, main.id) ? [{ kind: "plan" as const, actionId: planIdFor(ctx.stands, main.id)! }] : []),
          { kind: "camera", standId: main.id },
        ]
      : [],
  };
}

function slowReply(ctx: NibiContext): NibiReply {
  const ranked = ctx.stands
    .filter(isSeller)
    .map((stand) => ({ stand, speed: serviceDiagnosis(stand) }))
    .sort((a, b) => b.speed.seconds - a.speed.seconds);
  const slowest = ranked[0];
  if (!slowest) {
    return { title: "Nu am vendori de comparat", body: "Nu există standuri de mâncare sau baruri în datele live.", bullets: [], actions: [] };
  }
  return {
    title: `${slowest.stand.name} servește cel mai lent`,
    body: `${formatNum(slowest.speed.seconds, 0)} sec/comandă, ${slowest.stand.live.queueCount} oameni, ${formatMin(displayedWait(slowest.stand))}. ${slowest.speed.label}.`,
    bullets: ranked.slice(0, 4).map((row) => `${row.stand.name}: ${formatNum(row.speed.seconds, 0)} sec/comandă · ${row.speed.label}`),
    actions: [
      ...(planIdFor(ctx.stands, slowest.stand.id)
        ? [{ kind: "plan" as const, actionId: planIdFor(ctx.stands, slowest.stand.id)! }]
        : []),
      { kind: "camera", standId: slowest.stand.id },
    ],
  };
}

function tomorrowReply(ctx: NibiContext): NibiReply {
  const actions = nextDayActions(ctx.stands);
  const firstOpen = actions.find((action) => !ctx.appliedActionIds.includes(action.id)) ?? actions[0];
  return {
    title: `Planul pentru ${NEXT_DAY}`,
    body:
      actions.length === 0
        ? "Nu am o ajustare urgentă pentru mâine. Reiau după următorul vârf."
        : `Am ${actions.length} acțiuni concrete pentru mâine, din cozile și vânzările de azi. Bifează-le ca să intre în brief.`,
    bullets: actions.map((action) => {
      const mark = ctx.appliedActionIds.includes(action.id) ? "în plan" : "de aplicat";
      return `${action.title} · ${action.when} · ${mark}`;
    }),
    actions: firstOpen ? [{ kind: "plan", actionId: firstOpen.id }] : [],
  };
}

function productReply(ctx: NibiContext): NibiReply {
  const products = rollupProducts(ctx.stands);
  const top = products[0];
  const stock = nextDayActions(ctx.stands).find((action) => action.id.startsWith("stock-"));
  if (!top) {
    return { title: "Nu am vânzări de produse", body: "Standurile de mâncare și baruri nu au încă linii de produs.", bullets: [], actions: [] };
  }
  const host = [...top.stands].sort((a, b) => b.units15 - a.units15)[0];
  return {
    title: `${top.name} se vinde cel mai repede`,
    body: `${formatNum(top.units15 / 15, 1)} bucăți/min în ultimele 15 minute, ${formatRon(top.revenue15)} încasări simulate. Cel mai tare iese la ${host?.name ?? "bar"}. Pregătește stoc +30% pentru ${NEXT_DAY}.`,
    bullets: products.slice(0, 5).map((product) => `${product.name}: ${formatNum(product.units15 / 15, 1)}/min · ${formatNum(product.unitsSold, 0)} bucăți azi · ${formatRon(product.revenue15)} / 15 min`),
    actions: [
      ...(stock ? [{ kind: "plan" as const, actionId: stock.id }] : []),
      ...(host ? [{ kind: "camera" as const, standId: host.id }] : []),
    ],
  };
}

function safetyReply(ctx: NibiContext): NibiReply {
  const risks = ctx.stands
    .map((stand) => ({ stand, corridor: corridorAlert(stand) }))
    .filter((row): row is { stand: Stand; corridor: string } => row.corridor != null)
    .sort((a, b) => b.stand.live.queueCount - a.stand.live.queueCount);
  if (risks.length === 0) {
    return {
      title: "Niciun culoar nu e blocat",
      body: "Densitatea e sub pragul critic. Alerta de siguranță apare când o coadă trece de 24 de oameni pe un culoar de acces.",
      bullets: [],
      actions: [],
    };
  }
  const worst = risks[0];
  return {
    title: `${worst.stand.name} blochează un culoar`,
    body: `${worst.stand.live.queueCount} oameni pe ${worst.corridor}. Trimite Securitate / Ops să degajeze trecerea, apoi uită-te pe cadru.`,
    bullets: risks.map((row) => `${row.stand.name}: ${row.stand.live.queueCount} oameni · ${row.corridor}`),
    actions: [{ kind: "camera", standId: worst.stand.id }],
  };
}

function queueReply(ctx: NibiContext): NibiReply {
  const ranked = [...ctx.stands].sort((a, b) => b.live.queueCount - a.live.queueCount).slice(0, 4);
  const top = ranked[0];
  return {
    title: top ? `Cea mai lungă coadă e la ${top.name}` : "Nu am cozi",
    body: top
      ? `${top.live.queueCount} oameni, ${formatMin(displayedWait(top))}. Media pe festival e ${formatMin(totals(ctx.stands).avgWait)}.`
      : "Nu am standuri în stare.",
    bullets: ranked.map((stand) => `${stand.name}: ${stand.live.queueCount} oameni · ${formatMin(displayedWait(stand))}`),
    actions: top
      ? [
          ...(planIdFor(ctx.stands, top.id) ? [{ kind: "plan" as const, actionId: planIdFor(ctx.stands, top.id)! }] : []),
          { kind: "camera", standId: top.id },
        ]
      : [],
  };
}

function standReply(stand: Stand, ctx: NibiContext): NibiReply {
  const loss = balking(stand);
  const speed = serviceDiagnosis(stand);
  const corridor = corridorAlert(stand);
  return {
    title: stand.name,
    body: `${stand.live.queueCount} oameni, ${formatMin(displayedWait(stand))}, ${formatNum(speed.seconds, 0)} sec/comandă. ${speed.label}.${
      loss.peoplePerHour >= 1 ? ` Abandon ${formatNum(loss.peoplePerHour, 0)} oameni/oră, ${formatRon(loss.lostRonPerHour)}/oră.` : ""
    }${corridor ? ` Blochează ${corridor}.` : ""}`,
    bullets: stand.live.products.map(
      (product) => `${product.name}: ${formatNum(product.units15 / 15, 1)}/min · ${formatRon(product.units15 * product.priceRon)} / 15 min`,
    ),
    actions: [
      ...(planIdFor(ctx.stands, stand.id) ? [{ kind: "plan" as const, actionId: planIdFor(ctx.stands, stand.id)! }] : []),
      { kind: "camera", standId: stand.id },
    ],
  };
}

function overview(ctx: NibiContext): NibiReply {
  const kpi = totals(ctx.stands);
  const sensors = sensorStatus(ctx.stands);
  const decision = nibiDecision(ctx);
  const fastest = [...ctx.stands.filter(isSeller)].sort((a, b) => ordersPerMin(b) - ordersPerMin(a))[0];
  return {
    title: decision ? decision.headline : "Situația de acum",
    body: decision
      ? `${decision.detail} Pot detalia banii, valul, vendorul lent sau planul de mâine.`
      : "Spune-mi dacă vrei banii pierduți, valul de la scenă sau planul de mâine.",
    bullets: [
      `${sensors.online}/${sensors.total} camere active · ${sensors.pos}`,
      `${formatNum(kpi.people, 0)} oameni în cozi · așteptare ${formatMin(kpi.avgWait)}`,
      `Abandon ${formatNum(kpi.balkPeoplePerHour, 0)} oameni/oră · ${formatRon(kpi.balkRonPerHour)}/oră`,
      fastest ? `Cel mai rapid la vânzare: ${fastest.name}, ${formatNum(ordersPerMin(fastest), 1)} comenzi/min` : "",
    ].filter(Boolean),
    actions: decision
      ? [
          ...(decision.planActionId ? [{ kind: "plan" as const, actionId: decision.planActionId }] : []),
          { kind: "camera" as const, standId: decision.standId },
        ]
      : [],
  };
}

export function askNibi(question: string, ctx: NibiContext): NibiReply {
  const q = norm(question);
  if (!q) return overview(ctx);
  const stand = ctx.stands.find((item) => q.includes(norm(item.name)));
  if (has(q, ["ban", "pierd", "abandon", "venit", "ron"])) return moneyReply(ctx);
  if (has(q, ["val", "headliner", "scena", "scen", "main stage", "inainte"])) return stageReply(ctx);
  if (has(q, ["lent", "serv", "sec", "echipa", "echip", "vendor"])) return slowReply(ctx);
  if (has(q, ["maine", "ziua", "plan", "schimb", "brief"])) return tomorrowReply(ctx);
  if (has(q, ["produs", "vand", "vanz", "bere", "burger", "taco", "stoc", "repede"])) return productReply(ctx);
  if (has(q, ["sigur", "culoar", "densit", "bloc"])) return safetyReply(ctx);
  if (has(q, ["coad", "astept", "unde", "aglomer"])) return queueReply(ctx);
  if (has(q, ["cine esti", "ce esti", "ajutor", "nibi"])) {
    return {
      title: "Sunt Nibi",
      body: "Citesc starea live a dashboard-ului: cozi, așteptare, vânzări, abandon în RON/oră, secunde pe comandă, alertele de culoar și programul scenelor. Nu am nevoie de o cheie de API.",
      bullets: [...NIBI_CHIPS],
      actions: [],
    };
  }
  if (stand && !has(q, ["main stage"])) return standReply(stand, ctx);
  if (stand) return standReply(stand, ctx);
  return overview(ctx);
}
