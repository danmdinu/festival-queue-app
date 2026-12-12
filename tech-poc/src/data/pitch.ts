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
  "hackstage-left": "Pizza stânga",
  "hackstage-right": "Pizza dreapta",
  "nibiru-1": "Intrare Zi",
  "nibiru-2": "Bilete Seară",
  "nibiru-3": "Food Zi",
  "nibiru-4": "Food Noapte",
};

export const titles: Record<string, string> = {
  "hackstage-left": "Coada Trenta Pizza — Stânga",
  "hackstage-right": "Coada Trenta Pizza — Dreapta",
  "nibiru-1": "Intrare Zi",
  "nibiru-2": "Bilete Seară",
  "nibiru-3": "Food Zi",
  "nibiru-4": "Food Noapte",
};

export const errorLabels: Record<string, string> = {
  "nibiru-1": "+2,1%",
  "nibiru-2": "−8,7%",
  "nibiru-3": "−4,8%",
  "nibiru-4": "0,0%",
};

export const vlmLines: Record<string, string> = {
  "hackstage-left": "Două rulări: ~110–130, apoi ~130–150. Manual vizibil: 15. Total estimat: 60–90.",
  "hackstage-right": "Același cadru: ~18–22, apoi ~55–65. Oscilație de circa 3 ori.",
  "nibiru-1": "Două rulări: ~200, apoi ~280–320, față de 49 în ROI.",
  "nibiru-2": "Două rulări: ~40, apoi ~50, față de ~23 manual.",
  "nibiru-3": "Două rulări: ~20, apoi ~35, față de ~21 manual.",
  "nibiru-4": "Ambele rulări spun ~22, față de 17 în ROI.",
};
