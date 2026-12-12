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
  serviceDiagnosis,
  totals,
} from "./metrics";

export const NIBI_CHIPS = [
  "Unde pierd cei mai mulți bani acum?",
  "Ce fac înainte de valul de la NIBIRU Central Stage?",
  "Care vendor servește cel mai lent?",
  "Ce schimbări fac pentru mâine?",
  "Ce produse se vând cel mai repede?",
  "Unde se blochează toaletele?",
  "E val la intrări?",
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
    .filter(isSeller)
    .map((stand) => ({ stand, loss: balking(stand) }))
    .filter((row) => row.loss.peoplePerHour >= 1)
    .sort((a, b) => b.loss.lostRonPerHour - a.loss.lostRonPerHour || b.loss.peoplePerHour - a.loss.peoplePerHour);
}

function waveLine(ctx: NibiContext): string {
  const headliner = STAGE_SETS.find((set) => set.id === "main-headliner");
  if (!headliner) return "";
  const left = minutesLeft(headliner.endsInMin, ctx.showStartedAt, ctx.now);
  const when = left <= 0 ? "chiar acum" : left < 1 ? "în mai puțin de un minut" : `în ~${Math.round(left)} min`;
  return `Headliner-ul de pe ${headliner.stage} se termină ${when}. Valul merge spre ${headliner.rush}.`;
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
    headline: `${top.stand.name}: pierdere estimată ${formatRon(top.loss.lostRonPerHour)}/oră (scenariu simulat)`,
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
      body: "Am verificat abandonul: e sub prag peste tot. Te anunț eu când o așteptare trece de 10 minute.",
      bullets: [],
      actions: [],
    };
  }
  const speed = serviceDiagnosis(top.stand);
  const move = speed.diagnosis === "slow" ? "verifică echipa și mută un casier acolo" : "mută un casier acolo";
  return {
    title: `Pierdere estimată la ${top.stand.name} (scenariu simulat)`,
    body: `La ${top.stand.name}, pierderea estimată e ${formatRon(top.loss.lostRonPerHour)}/oră (scenariu simulat), ${formatNum(top.loss.peoplePerHour, 0)} oameni care pleacă. Sfatul meu acum: ${move}. ${waveLine(ctx)}`,
    bullets: rows.slice(0, 3).map((row) => {
      const corridor = corridorAlert(row.stand);
      return `${row.stand.name}: ${formatRon(row.loss.lostRonPerHour)}/oră (scenariu simulat) · ${formatNum(row.loss.peoplePerHour, 0)} oameni/oră · ${formatMin(displayedWait(row.stand))}${corridor ? ` · blochează ${corridor}` : ""}`;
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
  const main = ctx.stands.find((stand) => stand.id === "bar-central");
  const loss = main ? balking(main) : null;
  const bullets = sets.map((set) => {
    const left = minutesLeft(set.endsInMin, ctx.showStartedAt, ctx.now);
    const when = left <= 0 ? "chiar acum" : `~${Math.max(1, Math.round(left))} min`;
    return `${set.stage} · ${set.title} se termină în ${when} → val spre ${set.rush}`;
  });
  return {
    title: "Înainte de valul de la NIBIRU Central Stage",
    body: main
      ? `Valul de la NIBIRU Central Stage vine. ${waveLine(ctx)} Eu aș pune +1 POS și 2 oameni la ${main.name} chiar acum: sunt deja ${main.live.queueCount} oameni și ${formatMin(displayedWait(main))}${loss && loss.lostRonPerHour > 0 ? `, iar abandonul estimat e ${formatRon(loss.lostRonPerHour)}/oră (scenariu simulat)` : ""}.`
      : `Urmăresc scenele. ${waveLine(ctx)}`,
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
    return { title: "Nu am vendori de comparat", body: "Nu văd standuri de mâncare sau baruri în fluxul live, așa că nu pot compara servirea.", bullets: [], actions: [] };
  }
  return {
    title: `${slowest.stand.name} servește cel mai lent`,
    body: `Am comparat secundele pe comandă. ${slowest.stand.name} e cel mai lent: ${formatNum(slowest.speed.seconds, 0)} sec/comandă, cu ${slowest.stand.live.queueCount} oameni și ${formatMin(displayedWait(slowest.stand))}. Sfatul meu: ${slowest.speed.diagnosis === "slow" ? "verifică echipa înainte de următorul vârf" : "ține ritmul, cererea e mare și merită un POS în plus"}.`,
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
        ? "Pentru mâine nu am o mutare urgentă. Reiau eu după următorul vârf."
        : `Pentru mâine eu aș face ${actions.length} mutări, din ce văd azi. Prima: ${actions[0].title}. ${actions[0].when}. Spune-mi și o pun în plan.`,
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
    return { title: "Nu am vânzări de produse", body: "Încă nu văd linii de produs la mâncare și baruri, așa că nu îți pot spune ce stoc să pregătești.", bullets: [], actions: [] };
  }
  const host = [...top.stands].sort((a, b) => b.units15 - a.units15)[0];
  return {
    title: `${top.name} se vinde cel mai repede`,
    body: `${top.name} iese cel mai repede: ${formatNum(top.units15 / 15, 1)} bucăți/min, ${formatRon(top.revenue15)} în ultimele 15 minute (scenariu simulat). Eu aș pregăti +30% stoc pentru ${NEXT_DAY}, mai ales la ${host?.name ?? "bar"}.`,
    bullets: products.slice(0, 5).map((product) => `${product.name}: ${formatNum(product.units15 / 15, 1)}/min · ${formatNum(product.unitsSold, 0)} bucăți azi · ${formatRon(product.revenue15)} / 15 min (scenariu simulat)`),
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
      body: "Am verificat culoarele: niciunul nu e blocat. Te anunț eu când o coadă trece de 24 de oameni pe un acces.",
      bullets: [],
      actions: [],
    };
  }
  const worst = risks[0];
  return {
    title: `${worst.stand.name} blochează un culoar`,
    body: `Văd ${worst.stand.live.queueCount} oameni la ${worst.stand.name} și coada blochează ${worst.corridor}. Sfatul meu: trimite Securitate / Ops să degajeze trecerea, apoi uită-te pe cadru.`,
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
      ? `Cea mai lungă coadă pe care o văd e la ${top.name}: ${top.live.queueCount} oameni, ${formatMin(displayedWait(top))}. Media festivalului e ${formatMin(totals(ctx.stands).avgWait)}.`
      : "Nu văd standuri în flux chiar acum.",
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
    body: `La ${stand.name} văd ${stand.live.queueCount} oameni și ${formatMin(displayedWait(stand))}, ${formatNum(speed.seconds, 0)} sec/comandă. ${speed.diagnosis === "slow" ? "Sfatul meu: verifică echipa." : speed.diagnosis === "demand" ? "Sfatul meu: mută un casier, cererea e mare." : "Ritmul e stabil, nu aș muta oameni de aici."}${
      loss.peoplePerHour >= 1 ? ` Abandonul estimat e ${formatNum(loss.peoplePerHour, 0)} oameni/oră, ${formatRon(loss.lostRonPerHour)}/oră (scenariu simulat).` : ""
    }${corridor ? ` Coada blochează ${corridor}.` : ""}`,
    bullets: stand.live.products.map(
      (product) => `${product.name}: ${formatNum(product.units15 / 15, 1)}/min · ${formatRon(product.units15 * product.priceRon)} / 15 min (scenariu simulat)`,
    ),
    actions: [
      ...(planIdFor(ctx.stands, stand.id) ? [{ kind: "plan" as const, actionId: planIdFor(ctx.stands, stand.id)! }] : []),
      { kind: "camera", standId: stand.id },
    ],
  };
}

function overview(ctx: NibiContext): NibiReply {
  const kpi = totals(ctx.stands);
  const decision = nibiDecision(ctx);
  const fastest = [...ctx.stands.filter(isSeller)].sort((a, b) => ordersPerMin(b) - ordersPerMin(a))[0];
  return {
    title: decision ? decision.headline : "Situația de acum",
    body: decision
      ? `${moneyReply(ctx).body} Întreabă-mă de val, de vendorul lent sau de planul de mâine.`
      : "Spune-mi dacă vrei pierderea estimată, valul de la scenă sau planul de mâine.",
    bullets: [
      `${formatNum(kpi.people, 0)} oameni în cozi · așteptare ${formatMin(kpi.avgWait)}`,
      `Abandon estimat ${formatNum(kpi.balkPeoplePerHour, 0)} oameni/oră · ${formatRon(kpi.balkRonPerHour)}/oră (scenariu simulat)`,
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

export type NibiTip = {
  id: "now" | "wave" | "tomorrow" | "gates" | "util";
  chip: string;
  speech: string;
  actions: NibiAction[];
};

export function nibiTips(ctx: NibiContext): NibiTip[] {
  const now = moneyReply(ctx);
  const wave = stageReply(ctx);
  const tomorrow = tomorrowReply(ctx);
  const gates = gatesReply(ctx);
  const util = utilityReply(ctx);
  return [
    { id: "now", chip: "Sfat acum", speech: now.body, actions: now.actions },
    { id: "wave", chip: "Val Central Stage", speech: wave.body, actions: wave.actions },
    { id: "tomorrow", chip: "Plan mâine", speech: tomorrow.body, actions: tomorrow.actions },
    { id: "gates", chip: "Intrări", speech: gates.body, actions: gates.actions },
    { id: "util", chip: "Utilități", speech: util.body, actions: util.actions },
  ];
}

function gatesReply(ctx: NibiContext): NibiReply {
  const gates = ctx.stands
    .filter((stand) => stand.family === "intrari")
    .sort((a, b) => displayedWait(b) - displayedWait(a));
  const worst = gates[0];
  if (!worst) return { title: "Intrări", body: "Nu văd porți în fluxul live.", bullets: [], actions: [] };
  return {
    title: "Intrări",
    body: `La porți, ${worst.name} are ${worst.live.queueCount} oameni și ${formatMin(displayedWait(worst))}. ${displayedWait(worst) >= 12 ? "Sfatul meu: deschide porțile suplimentare care există deja." : "Fluxul de intrare încă ține."}`,
    bullets: gates.slice(0, 3).map((stand) => `${stand.name}: ${stand.live.queueCount} oameni · ${formatMin(displayedWait(stand))}`),
    actions: [{ kind: "camera", standId: worst.id }],
  };
}

function utilityReply(ctx: NibiContext): NibiReply {
  const utilities = ctx.stands
    .filter((stand) => stand.family === "utilitati")
    .sort((a, b) => displayedWait(b) - displayedWait(a));
  const worstToilet = utilities.find((stand) => stand.subcategory === "toalete");
  const calmToilet = utilities
    .filter((stand) => stand.subcategory === "toalete" && stand.id !== worstToilet?.id)
    .sort((a, b) => displayedWait(a) - displayedWait(b))[0];
  const redirect =
    worstToilet && calmToilet
      ? `La toalete, în Utilități, ${worstToilet.name} are ${formatMin(displayedWait(worstToilet))}. Sfatul meu: redirecționează spre ${calmToilet.name}, unde sunt ${formatMin(displayedWait(calmToilet))}.`
      : "Toaletele sunt în Utilități, lângă apă, încărcare și prim ajutor.";
  return {
    title: "Utilități",
    body: redirect,
    bullets: utilities.slice(0, 4).map((stand) => `${stand.name}: ${stand.live.queueCount} oameni · ${formatMin(displayedWait(stand))}`),
    actions: worstToilet ? [{ kind: "camera", standId: worstToilet.id }] : [],
  };
}

export function askNibi(question: string, ctx: NibiContext): NibiReply {
  const q = norm(question);
  if (!q) return overview(ctx);
  const stand = ctx.stands.find((item) => q.includes(norm(item.name)));
  if (has(q, ["ban", "pierd", "abandon", "venit", "ron"])) return moneyReply(ctx);
  if (has(q, ["toalet", "wc", "baie", "utilit", "cashless", "top-up", "topup", "garderob", "locker", "dozator", "apa", "incarc", "prim ajutor", "medical"])) return utilityReply(ctx);
  if (has(q, ["intrar", "check-in", "checkin", "poarta", "brat"])) return gatesReply(ctx);
  if (has(q, ["val", "headliner", "scena", "scen", "main stage", "inainte"])) return stageReply(ctx);
  if (has(q, ["lent", "serv", "sec", "echipa", "echip", "vendor"])) return slowReply(ctx);
  if (has(q, ["maine", "ziua", "plan", "schimb", "brief"])) return tomorrowReply(ctx);
  if (has(q, ["produs", "vand", "vanz", "bere", "burger", "taco", "stoc", "repede"])) return productReply(ctx);
  if (has(q, ["sigur", "culoar", "densit", "bloc"])) return safetyReply(ctx);
  if (has(q, ["coad", "astept", "unde", "aglomer"])) return queueReply(ctx);
  if (has(q, ["cine esti", "ce esti", "ajutor", "nibi"])) {
    return {
      title: "Sunt Nibi",
      body: "Aici vezi recomandările din scenariul de pe ecran: cozi, pierderi estimate și planul pentru mâine.",
      bullets: [...NIBI_CHIPS],
      actions: [],
    };
  }
  if (stand && !has(q, ["main stage"])) return standReply(stand, ctx);
  if (stand) return standReply(stand, ctx);
  return overview(ctx);
}
