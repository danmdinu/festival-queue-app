export const pitchOrder = [
  "hackstage-left",
  "hackstage-right",
  "nibiru-1",
  "nibiru-2",
  "nibiru-3",
  "nibiru-4",
] as const;

export const standIds: Record<string, string> = {
  "hackstage-left": "trenta-pizza-hackstage-left",
  "hackstage-right": "trenta-pizza-hackstage-right",
  "nibiru-1": "nibiru-intrare-zi",
  "nibiru-2": "nibiru-bilete-seara",
  "nibiru-3": "nibiru-food-zi",
  "nibiru-4": "nibiru-food-noapte",
};

export const tabLabels: Record<string, string> = {
  "hackstage-left": "Test cu poza de la Trenta Pizza — Nibiru Hackstage",
  "hackstage-right": "Trenta Pizza, dreapta",
  "nibiru-1": "Intrare, zi",
  "nibiru-2": "Bilete, seară",
  "nibiru-3": "Mâncare, zi",
  "nibiru-4": "Mâncare, noapte",
};

export const titles: Record<string, string> = {
  "hackstage-left": "Test cu poza de la Trenta Pizza — Nibiru Hackstage",
  "hackstage-right": "Coada la Trenta Pizza, dreapta (poză reală de la Hackstage)",
  "nibiru-1": "Intrarea, ziua, filmată de sus",
  "nibiru-2": "Biletele, seara, filmate de sus",
  "nibiru-3": "Mâncarea, ziua, filmată de sus",
  "nibiru-4": "Mâncarea, noaptea, filmată de sus",
};

export const errorLabels: Record<string, string> = {
  "nibiru-1": "+2,1%",
  "nibiru-2": "−8,7%",
  "nibiru-3": "−4,8%",
  "nibiru-4": "0,0%",
};

export const vlmLines: Record<string, string> = {
  "hackstage-left":
    "Pe aceeași poză a spus mai întâi ~110–130 de oameni, apoi ~130–150. Cu ochiul se văd 15, iar coada întreagă e estimată la 60–90.",
  "hackstage-right":
    "Pe aceeași poză a spus ~18–22, apoi ~55–65. Răspunsul s-a schimbat de circa 3 ori.",
  "nibiru-1": "A spus ~200, apoi ~280–320, deși în coadă sunt 49 de oameni. De 4 până la 6 ori prea mult.",
  "nibiru-2": "A spus ~40, apoi ~50, față de ~23 numărați de un om.",
  "nibiru-3": "A spus ~20, apoi ~35, față de ~21 numărați de un om.",
  "nibiru-4": "De ambele dăți a spus ~22, față de 17 oameni în coadă.",
};
