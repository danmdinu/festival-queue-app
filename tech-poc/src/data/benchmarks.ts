import type { StatusName } from "../lib/format";

export const BENCHMARK_STAMP = "12 decembrie 2026, 17:42";

export const VLM_PROMPT =
  "Uită-te la această poză și spune scurt: 1) Câți oameni estimezi că stau efectiv la coadă (nu trecători)? 2) Ce tip de coadă pare? 3) Cam cât ar fi timpul de așteptare în minute? Răspunde scurt cu cifre concrete.";

export type VlmRun = {
  run: 1 | 2;
  latencyS: number;
  ticks: number;
  response: string;
};

export type Scene = {
  id: string;
  group: "nibiru" | "hackstage";
  label: string;
  file: string;
  width: number;
  height: number;
  gdpr: boolean;
  angle: string;
  highlight: string;
  manual: { value: string; lines: string[] };
  edge: {
    inRoi: number;
    outsideRoi: number;
    latencyS: number;
    latencyNote: string;
    methodLine: string;
    L: number;
    lambda: number;
    lambdaNote: string;
    W: number;
    status: StatusName;
    calibration: number;
    calibrationNote: string;
  };
  vlm: VlmRun[];
  structured?: {
    count: number;
    range: [number, number];
    latencyS: number;
    note: string;
  };
};

const lines = (...parts: string[]) => parts.join("\n");

export const scenes: Scene[] = [
  {
    id: "nibiru-1",
    group: "nibiru",
    label: "Intrare Zi",
    file: "nibiru_1_intrare_zi",
    width: 1280,
    height: 720,
    gdpr: false,
    angle: "De sus, CCTV 3–4 m",
    highlight:
      "Aceeași poză, două rulări: ~200, apoi ~280–320. Numărarea manuală este ~48. Modelul vede de circa 4–6 ori mai mulți oameni.",
    manual: {
      value: "~48",
      lines: ["Persoane la coada de intrare, numărate manual pe cadrul de sus."],
    },
    edge: {
      inRoi: 49,
      outsideRoi: 19,
      latencyS: 2.99,
      latencyNote: "CPU, YOLO11x pe felii. Cele 4 scene Nibiru stau între 2,85 și 2,99 s.",
      methodLine: "Simplu 51 · simplu în ROI 43 · felii 68 · felii + ROI 49",
      L: 49,
      lambda: 25,
      lambdaNote: "5 culoare scanner × 5/min",
      W: 2,
      status: "verde",
      calibration: 1,
      calibrationNote: "Factor măsurat pe acest set: 1,00×. Pe CCTV real, circa 1,15×.",
    },
    vlm: [
      {
        run: 1,
        latencyS: 8.24,
        ticks: 28_806_000,
        response: lines(
          "1) ~200 oameni la coadă",
          "2) Coada de intrare (securitate + validare)",
          "3) ~45-60 minute",
        ),
      },
      {
        run: 2,
        latencyS: 8.74,
        ticks: 17_704_000,
        response: lines(
          "1) ~280-320 persoane la coadă (în liniile delimitate de bariere).",
          "2) Coadă de intrare (probabil validare bilete + securitate).",
          "3) 35-50 minute estimat.",
        ),
      },
    ],
  },
  {
    id: "nibiru-2",
    group: "nibiru",
    label: "Bilete Seară",
    file: "nibiru_2_bilete_seara",
    width: 1280,
    height: 720,
    gdpr: false,
    angle: "De sus, CCTV 3–4 m",
    highlight: "Manual ~23. Prima rulare spune ~40, a doua spune ~50.",
    manual: {
      value: "~23",
      lines: ["Persoane la cozile de bilete, numărate manual."],
    },
    edge: {
      inRoi: 21,
      outsideRoi: 31,
      latencyS: 2.85,
      latencyNote: "CPU, YOLO11x pe felii. Cel mai rapid cadru din cele patru scene Nibiru.",
      methodLine: "Simplu 40 · simplu în ROI 18 · felii 52 · felii + ROI 21",
      L: 21,
      lambda: 6,
      lambdaNote: "4 ghișee active × 1,5/min",
      W: 3.5,
      status: "verde",
      calibration: 1,
      calibrationNote: "Factor măsurat pe acest set: 1,00×. Pe CCTV real, circa 1,15×.",
    },
    vlm: [
      {
        run: 1,
        latencyS: 8.35,
        ticks: 28_706_000,
        response: lines(
          "1) ~40 oameni la coadă (în total la cele 3 containere principale).",
          "2) Cozi separate, câte una per food truck/container.",
          "3) 15-25 minute.",
        ),
      },
      {
        run: 2,
        latencyS: 9.11,
        ticks: 19_279_000,
        response: lines(
          "1) ~50 persoane la coadă",
          "2) Cozi separate per container (3-4 linii paralele)",
          "3) 15-20 minute",
        ),
      },
    ],
  },
  {
    id: "nibiru-3",
    group: "nibiru",
    label: "Food Zi",
    file: "nibiru_3_food_zi",
    width: 1280,
    height: 720,
    gdpr: false,
    angle: "De sus, CCTV 3–4 m",
    highlight: "Manual ~21. Prima rulare spune ~20, a doua spune ~35, pe același cadru.",
    manual: {
      value: "~21",
      lines: ["Persoane la coada de mâncare, numărate manual."],
    },
    edge: {
      inRoi: 20,
      outsideRoi: 29,
      latencyS: 2.88,
      latencyNote: "CPU, YOLO11x pe felii.",
      methodLine: "Simplu 43 · simplu în ROI 20 · felii 49 · felii + ROI 20",
      L: 20,
      lambda: 1.8,
      lambdaNote: "1 ghișeu, 2 casieri × 0,9/min",
      W: 11.1,
      status: "rosu",
      calibration: 1,
      calibrationNote: "Factor măsurat pe acest set: 1,00×. Pe CCTV real, circa 1,15×.",
    },
    vlm: [
      {
        run: 1,
        latencyS: 10.37,
        ticks: 33_531_000,
        response: lines(
          "Răspuns scurt:",
          "1) ~20 persoane stau efectiv la coadă (linie clară, ordonată).",
          "2) Coadă la food & drinks (festival food truck).",
          "3) ~10-12 minute timp de așteptare estimat.",
        ),
      },
      {
        run: 2,
        latencyS: 8.2,
        ticks: 17_504_000,
        response: lines(
          "1) ~35 persoane la coadă",
          "2) Coada la bar/food-truck (băuturi)",
          "3) ~15-20 minute",
        ),
      },
    ],
  },
  {
    id: "nibiru-4",
    group: "nibiru",
    label: "Food Noapte",
    file: "nibiru_4_food_noapte",
    width: 1280,
    height: 720,
    gdpr: false,
    angle: "De sus, CCTV 3–4 m",
    highlight:
      "Ambele rulări spun ~22, față de ~17 manual. Numărul se repetă, timpul estimat nu: 20–25 min, apoi ~15–20 min.",
    manual: {
      value: "~17",
      lines: ["Persoane la coada de mâncare, noaptea, numărate manual."],
    },
    edge: {
      inRoi: 17,
      outsideRoi: 21,
      latencyS: 2.86,
      latencyNote: "CPU, YOLO11x pe felii.",
      methodLine: "Simplu 31 · simplu în ROI 17 · felii 38 · felii + ROI 17",
      L: 17,
      lambda: 2,
      lambdaNote: "1 ghișeu, 2 casieri × 1,0/min",
      W: 8.5,
      status: "galben",
      calibration: 1,
      calibrationNote: "Factor măsurat pe acest set: 1,00×. Pe CCTV real, circa 1,15×.",
    },
    vlm: [
      {
        run: 1,
        latencyS: 7.94,
        ticks: 28_006_000,
        response: lines(
          "1) ~22 persoane la coadă (linie clară, nu trecători).",
          "2) Coadă unică la food truck/container (comenzi).",
          "3) 20-25 minute estimat.",
        ),
      },
      {
        run: 2,
        latencyS: 10.33,
        ticks: 21_354_000,
        response: lines(
          "Răspuns scurt:",
          "1) ~22 persoane stau efectiv la coadă (linie clară, nu trecători).",
          "2) Coadă la food truck/bar (comenzi la tejghea).",
          "3) ~15-20 minute timp estimat de așteptare.",
        ),
      },
    ],
  },
  {
    id: "hackstage-left",
    group: "hackstage",
    label: "Trenta Pizza Stânga",
    file: "hackstage_trenta_pizza",
    width: 1600,
    height: 900,
    gdpr: false,
    angle: "Nivelul ochilor, captură reală",
    highlight:
      "Manual se văd 15 oameni, iar totalul estimat cu ocluzie este 60–90. VLM-ul spune ~110–130, apoi ~130–150.",
    manual: {
      value: "15 vizibili",
      lines: [
        "Vizibili în cadru: 15.",
        "Total estimat, cu ocluzia: 60–90.",
        "Camera stă la nivelul ochilor. Capătul cozii nu se vede.",
      ],
    },
    edge: {
      inRoi: 27,
      outsideRoi: 4,
      latencyS: 4.56,
      latencyNote: "CPU, felii la conf 0,15, pe cadrul de 1600×900. Simplu: 1,01 s.",
      methodLine: "Simplu 23 · felii conf 0,25: 27 · felii conf 0,15: 31 · în ROI: 27",
      L: 70,
      lambda: 2,
      lambdaNote: "1 tejghea de pizza, coada din stânga, 2 pers/min",
      W: 35,
      status: "rosu",
      calibration: 2.6,
      calibrationNote:
        "Detectorul brut dă 27 în ROI. Cu factorul 2,6×, L folosit este 70. Factorul e setat din estimarea de ocluzie pe acest singur cadru (în eșantion, nevalidat). De sus, la 3–4 m, ocluzia cade.",
    },
    vlm: [
      {
        run: 1,
        latencyS: 9.46,
        ticks: 37_456_000,
        response: lines(
          "1) ~110-130 persoane la coadă",
          "2) Coada neregulată (aglomerată) pentru un stand/eveniment",
          "3) 20-30 minute",
        ),
      },
      {
        run: 2,
        latencyS: 9.8,
        ticks: 22_303_000,
        response: lines(
          "Răspuns scurt:",
          "1) ~130-150 persoane stau efectiv la coadă (mulțime compactă, nu trecători).",
          "2) Coadă de intrare / înregistrare la eveniment (coadă lungă, organizată în masă).",
          "3) 35-50 minute timp estimat de așteptare.",
        ),
      },
    ],
    structured: {
      count: 65,
      range: [50, 85],
      latencyS: 13,
      note: "Alt prompt, același model. A etichetat coada ca intrare cu scanare. Adevărul pe acest cadru: coadă la pizza, stânga.",
    },
  },
  {
    id: "hackstage-right",
    group: "hackstage",
    label: "Trenta Pizza Dreapta",
    file: "hackstage_entry_queue",
    width: 1600,
    height: 900,
    gdpr: false,
    angle: "Nivelul ochilor, captură reală",
    highlight:
      "Aceeași poză, două rulări: ~18–22, apoi ~55–65. Oscilație de circa 3 ori, pe cadrul exact.",
    manual: {
      value: "45 vizibili",
      lines: [
        "Vizibili în cadru: 45.",
        "Total estimat: 50–65.",
        "Camera e în spatele cozii, la nivelul ochilor. După arcadă, oamenii se acoperă.",
      ],
    },
    edge: {
      inRoi: 17,
      outsideRoi: 6,
      latencyS: 4.31,
      latencyNote: "CPU, felii la conf 0,15, pe cadrul de 1600×900. Simplu: 1,02 s.",
      methodLine: "Simplu 22 · felii conf 0,25: 19 · felii conf 0,15: 23 · în ROI: 17",
      L: 49,
      lambda: 2,
      lambdaNote: "1 tejghea de pizza, coada din dreapta, 2 pers/min",
      W: 24.5,
      status: "rosu",
      calibration: 2.9,
      calibrationNote:
        "Detectorul brut dă 17 în ROI. Cu factorul 2,9×, L folosit este 49. Factorul e setat din estimarea de ocluzie pe acest singur cadru (în eșantion, nevalidat). Montarea de sus, la 3–4 m, este cea recomandată.",
    },
    vlm: [
      {
        run: 1,
        latencyS: 11.97,
        ticks: 41_681_000,
        response: lines(
          "1) ~18-22 persoane la coadă (în zona cu bariere roșii + prelungire).",
          "2) Coada de intrare la un eveniment/tech party.",
          "3) ~25-35 minute.",
        ),
      },
      {
        run: 2,
        latencyS: 11.22,
        ticks: 24_603_000,
        response: lines(
          "1) ~55-65 persoane la coadă",
          "2) Coadă de acces la eveniment (hackathon/tech)",
          "3) 20-30 minute estimat",
        ),
      },
    ],
    structured: {
      count: 55,
      range: [45, 70],
      latencyS: 12.5,
      note: "Alt prompt, același model. A etichetat coada ca intrare cu scanare. Adevărul pe acest cadru: coadă la pizza, dreapta. Fișierul sursă este hackstage_entry_queue.jpg.",
    },
  },
];

export const sceneGroups = [
  { id: "nibiru" as const, label: "NIBIRU, de sus" },
  { id: "hackstage" as const, label: "Hackstage, capturi reale" },
];

export function sceneById(id: string): Scene {
  const scene = scenes.find((item) => item.id === id);
  if (!scene) throw new Error(`Scenă necunoscută: ${id}`);
  return scene;
}

export const referenceSet = {
  sureImages: 5,
  yoloMae: 11.8,
  yoloBias: -9.7,
  yoloMae7: 17.6,
  yoloBias7: -16.1,
  yoloCpuS: 2.4,
  vlmMae: 10.2,
  vlmBias: 6.8,
  vlmMae7: 12.5,
  vlmBias7: 7.4,
  vlmApiS: "12–16",
  nibiruError: "0–9%",
  yolo11nMae: 16.6,
  yolo11nCpuS: 0.2,
};

export const stabilityRuns = [
  { image: "a_intrare_zi", manual: "35", runs: "32, 32, 34, 38" },
  { image: "d_cashless_topup", manual: "~54", runs: "62, 68, 52, 68" },
  { image: "c_toalete_amurg", manual: "19", runs: "23, 24, 23, 22" },
];

export type AngleScene = {
  id: string;
  label: string;
  file: string;
  altRaw: string;
  altDet: string;
  facts: { label: string; value: string }[];
};

export type AngleMode = {
  id: string;
  label: string;
  summary: string;
  scenes: AngleScene[];
};

export const angleModes: AngleMode[] = [
  {
    id: "overhead",
    label: "De sus, 3–4 m",
    summary:
      "De sus se văd capetele, fără ocluzie și fără fețe frontale. Poligonul lasă trecătorii în afara numărului. La food truck, detectorul vede 20 de oameni fără ROI și exact 6 cu ROI.",
    scenes: [
      {
        id: "nibiru-overhead",
        label: "Intrare Zi",
        file: "nibiru_1_intrare_zi",
        altRaw: "Intrarea NIBIRU văzută de sus, în timpul zilei, fără detecții",
        altDet: "Aceeași intrare, cu oameni în ROI marcați verde și trecătorii în roșu",
        facts: [
          { label: "Manual", value: "~48" },
          { label: "În ROI", value: "49" },
          { label: "În afara ROI", value: "19" },
          { label: "Felii, tot cadrul", value: "68" },
        ],
      },
      {
        id: "food-truck",
        label: "Food truck",
        file: "e_food_truck",
        altRaw: "Food truck văzut de sus, coadă scurtă lângă tejghea",
        altDet: "Food truck cu ROI: 6 oameni în coadă, restul excluși",
        facts: [
          { label: "Manual", value: "6" },
          { label: "Fără ROI", value: "20 (+233%)" },
          { label: "Cu ROI", value: "6 (0%)" },
          { label: "Conf 0,15 + ROI", value: "6" },
        ],
      },
    ],
  },
  {
    id: "eye",
    label: "Nivelul ochilor, 1,7 m",
    summary:
      "După primii 3–4 oameni, restul se acoperă. Fețele sunt frontale: cea mai slabă variantă pentru GDPR. VLM-ul spune 48, deși se văd circa 16. YOLO11x cu ROI vede 14, cam cât e vizibil.",
    scenes: [
      {
        id: "eye-level",
        label: "Coadă la nivelul ochilor",
        file: "front_d_nivel_ochi",
        altRaw: "Coadă filmată de la 1,7 metri, cu fețe în prim-plan",
        altDet: "Aceeași coadă, cu detecțiile YOLO11x și poligonul ROI",
        facts: [
          { label: "Manual, vizibili", value: "~16" },
          { label: "VLM grok-4.3", value: "48" },
          { label: "YOLO ROI, conf 0,25", value: "13" },
          { label: "YOLO ROI, conf 0,15", value: "14" },
        ],
      },
    ],
  },
  {
    id: "crowd",
    label: "Mulțime, fără culoar",
    summary:
      "Când coada se pierde în public, VLM-ul numără toată mulțimea: 115, față de circa 20 pe culoar. ROI-ul izolează culoarul și întoarce 18.",
    scenes: [
      {
        id: "bar-markers",
        label: "Bar, culoar cu marcaje",
        file: "front_a_bar_markere",
        altRaw: "Bar de festival văzut de sus, cu culoar și mulțime în fundal",
        altDet: "Același bar, cu culoarul izolat de poligonul ROI",
        facts: [
          { label: "Manual, pe culoar", value: "~20" },
          { label: "VLM", value: "115 (95–135)" },
          { label: "YOLO felii, fără ROI", value: "42" },
          { label: "YOLO ROI, conf 0,15", value: "18" },
        ],
      },
    ],
  },
];

export type PlazaStand = {
  id: string;
  name: string;
  L: number;
  lambda: number;
  lambdaNote: string;
  W: number;
  status: StatusName;
  source: string;
};

export const plazaStands: PlazaStand[] = [
  {
    id: "bar-nord",
    name: "Bar Nord",
    L: 18,
    lambda: 4.5,
    lambdaNote: "3 barmani × 1,5/min",
    W: 4,
    status: "verde",
    source: "front_a_bar_markere · YOLO11x felii + ROI, conf 0,15 = 18. Manual: ~20 pe culoar.",
  },
  {
    id: "burger",
    name: "Burger Stand",
    L: 20,
    lambda: 1.8,
    lambdaNote: "1 ghișeu, 2 casieri × 0,9/min",
    W: 11.1,
    status: "rosu",
    source: "nibiru_3_food_zi · 20 în ROI, λ 1,8/min, W 11,1 min.",
  },
  {
    id: "pizza",
    name: "Pizza Express",
    L: 17,
    lambda: 2,
    lambdaNote: "1 ghișeu, 2 casieri × 1,0/min",
    W: 8.5,
    status: "galben",
    source: "nibiru_4_food_noapte · 17 în ROI, λ 2,0/min, W 8,5 min.",
  },
  {
    id: "cashless",
    name: "Cashless Top-Up",
    L: 38,
    lambda: 1,
    lambdaNote: "1 ghișeu cashless × 1/min",
    W: 38,
    status: "rosu",
    source: "d_cashless_topup · YOLO11x felii + ROI, conf 0,15 = 38. Manual: ~54 (±4).",
  },
];

export type LambdaPreset = {
  id: string;
  label: string;
  lambda: number;
  L: number;
  note: string;
};

export const lambdaPresets: LambdaPreset[] = [
  {
    id: "intrare",
    label: "Intrare scanner 25/min",
    lambda: 25,
    L: 49,
    note: "5 culoare × 5/min · L din Intrare Zi",
  },
  {
    id: "bilete",
    label: "Bilete 4 ghișee 6/min",
    lambda: 6,
    L: 21,
    note: "4 ghișee × 1,5/min · L din Bilete Seară",
  },
  {
    id: "food",
    label: "Food 1 ghișeu 1,8/min",
    lambda: 1.8,
    L: 20,
    note: "2 casieri × 0,9/min · L din Food Zi",
  },
  {
    id: "bar",
    label: "Bar 3 barmani 4,5/min",
    lambda: 4.5,
    L: 18,
    note: "3 × 1,5/min · L din culoarul de la bar",
  },
];

export const pipeline = [
  { step: "01", title: "Cameră montată sus (3–4 m)", text: "La înălțimea potrivită pentru coadă" },
  { step: "02", title: "YOLO11x Tiled + ROI", text: "Numără doar în poligon" },
  { step: "03", title: "Număr L + POS λ", text: "Coada și ritmul de servire" },
  { step: "04", title: "W = L / λ", text: "Legea lui Little" },
  { step: "05", title: "JSON Live", text: "Către organizator și aplicație" },
];
