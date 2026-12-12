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
  "gate-nord": "culoarul Acces Rapid Nord",
  "gate-sud": "culoarul Acces Rapid Sud",
  "bar-arena": "culoarul de la NIBIRU Arena",
  "bar-central": "culoarul de la NIBIRU Central Stage",
  "food-pizzamafia": "aleea Music Spot",
  "food-lamici": "aleea Food Corner Nord",
  "wc-arena": "accesul la Toalete NIBIRU Arena",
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
    stage: "NIBIRU Arena",
    title: "Set de seară",
    endsInMin: 7,
    rush: "Bar NIBIRU Arena și Acces Sud",
  },
  {
    id: "main-headliner",
    stage: "NIBIRU Central Stage",
    title: "Headliner",
    endsInMin: 18,
    rush: "Bar Central Stage și Pizza Mafia · Music Spot",
  },
  {
    id: "nebula-tent",
    stage: "Piațeta Nibiru",
    title: "Actul de seară",
    endsInMin: 41,
    rush: "La Mici · Food Corner Nord și Bar The Fool",
  },
];

export function peakFor(standId: string): Peak {
  return PEAKS[standId] ?? { window: "18:00–20:00", reason: "intervalul aglomerat de azi" };
}

export function minutesLeft(endsInMin: number, startedAt: number, now: number): number {
  return endsInMin - (now - startedAt) / 60000;
}
