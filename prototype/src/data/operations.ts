export const FESTIVAL_DAY = "Ziua 1";
export const NEXT_DAY = "Ziua 2";

export type Peak = {
  window: string;
  reason: string;
};

export const PEAKS: Record<string, Peak> = {
  "poarta-nord": { window: "16:00–17:30", reason: "valul de intrare" },
  "poarta-plaja": { window: "15:30–16:40", reason: "accesul de pe faleză" },
  "nebula-grill": { window: "19:10–20:40", reason: "cina dinaintea scenei" },
  "rock-tacos": { window: "20:00–21:20", reason: "fluxul de după primul act" },
  "beach-bar": { window: "17:40–19:00", reason: "apusul pe faleză" },
  "main-stage-bar": { window: "21:40–23:10", reason: "headliner-ul de pe Main Stage" },
  "garden-bar": { window: "18:30–20:00", reason: "plimbarea de pe promenadă" },
  "cashless-plaza": { window: "18:20–19:30", reason: "top-up-ul dinainte de cină" },
  "intrare-sud": { window: "16:10–17:40", reason: "check-in-ul de brățări" },
  "acces-vip": { window: "17:00–19:00", reason: "acreditările de presă" },
  "toalete-main-stage": { window: "21:20–23:00", reason: "pauza de dinaintea headliner-ului" },
  "toalete-food-court": { window: "19:00–20:30", reason: "fluxul de la cină" },
  "topup-nord": { window: "18:00–19:20", reason: "încărcarea brățărilor" },
  "apa-plaja": { window: "15:30–17:30", reason: "setul de pe plajă" },
  "garderoba-est": { window: "16:30–18:30", reason: "predarea bagajelor" },
};

/** Corridors a long queue can block. */
export const CORRIDORS: Record<string, string> = {
  "poarta-nord": "culoarul de intrare spre Main Stage",
  "main-stage-bar": "culoarul de acces la scenă",
  "nebula-grill": "aleea din Food Court Nord",
  "cashless-plaza": "trecerea prin piața centrală",
  "intrare-sud": "culoarul de check-in sud",
  "toalete-main-stage": "accesul la toaletele de lângă Main Stage",
};

export type StageSet = {
  id: string;
  stage: string;
  title: string;
  endsInMin: number;
  rush: string;
};

export const STAGE_SETS: StageSet[] = [
  {
    id: "beach-set",
    stage: "Beach Stage",
    title: "Set de apus",
    endsInMin: 7,
    rush: "Beach Bar și Poarta Plajă",
  },
  {
    id: "main-headliner",
    stage: "Main Stage",
    title: "Headliner",
    endsInMin: 18,
    rush: "barurile din jur și food court-ul",
  },
  {
    id: "nebula-tent",
    stage: "Nebula Tent",
    title: "Actul de seară",
    endsInMin: 41,
    rush: "Food Court Nord și Garden Bar",
  },
];

export function peakFor(standId: string): Peak {
  return PEAKS[standId] ?? { window: "18:00–20:00", reason: "intervalul aglomerat de azi" };
}

export function minutesLeft(endsInMin: number, startedAt: number, now: number): number {
  return endsInMin - (now - startedAt) / 60000;
}
