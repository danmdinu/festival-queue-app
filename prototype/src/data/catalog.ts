import type { Family, Subcategory } from "../types";

export type CatalogRow = {
  id: string;
  name: string;
  zone: string;
  family: Family;
  subcategory: Subcategory;
  queue: number;
  rate: number;
  open: number;
  max: number;
  staff: number;
  unit: string;
  price: number;
  sold: number;
  backlog: number;
};

function row(
  id: string,
  name: string,
  zone: string,
  family: Family,
  subcategory: Subcategory,
  queue: number,
  rate: number,
  open: number,
  max: number,
  staff: number,
  unit: string,
  price = 0,
  sold = 0,
  backlog = 0,
): CatalogRow {
  return { id, name, zone, family, subcategory, queue, rate, open, max, staff, unit, price, sold, backlog };
}

const food = (
  id: string,
  name: string,
  zone: string,
  queue: number,
  rate: number,
  price: number,
  sold: number,
  backlog: number,
  open = 2,
  max = 4,
  staff = 4,
): CatalogRow => row(id, name, zone, "food", "stand", queue, rate, open, max, staff, "case", price, sold, backlog);

const bar = (
  id: string,
  name: string,
  zone: string,
  queue: number,
  rate: number,
  price: number,
  sold: number,
  backlog: number,
  open = 2,
  max = 4,
  staff = 3,
): CatalogRow => row(id, name, zone, "bar", "stand", queue, rate, open, max, staff, "stații", price, sold, backlog);

const gate = (
  id: string,
  name: string,
  zone: string,
  queue: number,
  rate: number,
  open: number,
  max: number,
  staff: number,
): CatalogRow => row(id, name, zone, "intrari", "poarta", queue, rate, open, max, staff, "porți");

const util = (
  id: string,
  name: string,
  zone: string,
  subcategory: Subcategory,
  queue: number,
  rate: number,
  open: number,
  max: number,
  staff: number,
  unit: string,
): CatalogRow => row(id, name, zone, "utilitati", subcategory, queue, rate, open, max, staff, unit);

/** 15 points per category. The first names in each group are the official NIBIRU 2026 points from FestivalApp. */
export const CATALOG: CatalogRow[] = [
  food("food-pizzamafia", "Pizza Mafia · Music Spot", "Music Spot", 36, 1.6, 48, 310, 18, 2, 4, 4),
  food("food-lamici", "La Mici · Food Corner Nord", "Food Corner Nord", 30, 1.6, 36, 220, 14, 2, 3, 3),
  food("food-burgr", "Burgr Factory · Food Corner Nord", "Food Corner Nord", 28, 2, 32, 260, 12),
  food("food-kfc", "KFC · Food Corner Central", "Food Corner Central", 24, 2, 46, 280, 12),
  food("food-vitium", "Vitium Burgers · Food Corner Est", "Food Corner Est", 22, 2, 34, 190, 10),
  food("food-central-2", "Food Corner Central · Grill", "Food Corner Central", 20, 2, 42, 150, 8, 2, 3, 3),
  food("food-nord-2", "Food Corner Nord · Street", "Food Corner Nord", 18, 2, 30, 240, 8),
  food("food-est-2", "Food Corner Est · Wrap", "Food Corner Est", 16, 2, 38, 130, 6),
  food("food-piateta", "Piațeta Nibiru · Food", "Piațeta Nibiru", 14, 2, 36, 210, 6),
  food("food-music-2", "Music Spot · Food", "Music Spot", 12, 2, 28, 160, 4, 2, 2, 2),
  food("food-arena", "NIBIRU Arena · Food", "NIBIRU Arena", 10, 2, 32, 120, 3, 2, 2, 2),
  food("food-berarie", "Berăria Nibiru · Food", "Berăria Nibiru", 8, 2, 34, 90, 2, 1, 2, 2),
  food("food-central-stage", "Central Stage · Food", "NIBIRU Central Stage", 6, 2, 40, 70, 2, 1, 2, 2),
  food("food-fool", "The Fool · Food", "The Fool Stand-up Comedy", 4, 2, 36, 55, 1, 1, 2, 2),
  food("food-parc", "Parc de Distracții · Food", "Parc de Distracții", 2, 2, 24, 40, 1, 1, 2, 1),

  bar("bar-arena", "Bar NIBIRU Arena", "NIBIRU Arena", 32, 1.6, 28, 480, 20, 3, 5, 5),
  bar("bar-berarie", "Bar Berăria Nibiru by Ursus", "Berăria Nibiru", 24, 1.6, 36, 210, 14, 2, 3, 3),
  bar("bar-central", "Bar Central Stage", "NIBIRU Central Stage", 20, 2, 22, 360, 10),
  bar("bar-fool", "Bar The Fool", "The Fool Stand-up Comedy", 16, 2, 42, 140, 8),
  bar("bar-piateta", "Bar Piațeta Nibiru", "Piațeta Nibiru", 14, 2, 30, 190, 6, 2, 3, 2),
  bar("bar-music", "Bar Music Spot", "Music Spot", 12, 2, 26, 170, 6),
  bar("bar-food-nord", "Bar Food Corner Nord", "Food Corner Nord", 10, 2, 24, 150, 4),
  bar("bar-food-central", "Bar Food Corner Central", "Food Corner Central", 8, 2, 38, 80, 3, 1, 2, 2),
  bar("bar-food-est", "Bar Food Corner Est", "Food Corner Est", 6, 2, 32, 95, 2, 1, 2, 2),
  bar("bar-hype", "Bar Hype Play", "Hype Play", 8, 4, 20, 220, 2, 2, 3, 3),
  bar("bar-parc", "Bar Parc de Distracții", "Parc de Distracții", 6, 4, 40, 60, 1, 1, 2, 2),
  bar("bar-muzeu", "Bar Muzeul Planetelor", "Muzeul Planetelor", 4, 4, 34, 50, 1, 1, 2, 2),
  bar("bar-roata", "Bar Roata Panoramică", "Roata Panoramică", 3, 4, 28, 35, 1, 1, 2, 1),
  bar("bar-theatre", "Bar Nibiru Space Theatre", "Nibiru Space Theatre", 2, 4, 48, 40, 1, 1, 2, 2),
  bar("bar-camping", "Bar Camping", "Camping", 1, 4, 26, 25, 1, 1, 2, 1),

  gate("gate-sud", "Acces Sud", "Acces Rapid Sud", 48, 2, 4, 8, 6),
  gate("gate-nord", "Acces Nord", "Acces Rapid Nord", 36, 3, 4, 6, 8),
  gate("gate-camping", "Acces Camping", "Camping", 20, 2, 3, 6, 5),
  gate("gate-arena", "Acces NIBIRU Arena", "NIBIRU Arena", 16, 2, 2, 4, 4),
  gate("gate-central", "Acces Central Stage", "NIBIRU Central Stage", 12, 2, 1, 2, 2),
  gate("gate-berarie", "Acces Berăria Nibiru", "Berăria Nibiru", 10, 2, 2, 4, 3),
  gate("gate-food-nord", "Acces Food Corner Nord", "Food Corner Nord", 8, 2, 2, 3, 3),
  gate("gate-food-central", "Acces Food Corner Central", "Food Corner Central", 6, 2, 1, 3, 2),
  gate("gate-food-est", "Acces Food Corner Est", "Food Corner Est", 8, 4, 2, 4, 3),
  gate("gate-fool", "Acces The Fool", "The Fool Stand-up Comedy", 6, 4, 2, 3, 3),
  gate("gate-music", "Acces Music Spot", "Music Spot", 4, 4, 1, 2, 2),
  gate("gate-piateta", "Acces Piațeta Nibiru", "Piațeta Nibiru", 3, 4, 1, 2, 2),
  gate("gate-hype", "Acces Hype Play", "Hype Play", 2, 4, 1, 2, 2),
  gate("gate-parc", "Acces Parc de Distracții", "Parc de Distracții", 2, 5, 1, 2, 2),
  gate("gate-theatre", "Acces Space Theatre", "Nibiru Space Theatre", 1, 4, 1, 2, 1),

  util("wc-arena", "Toalete NIBIRU Arena", "NIBIRU Arena", "toalete", 40, 2, 2, 4, 3, "grupuri"),
  util("wc-central", "Toalete Central Stage", "NIBIRU Central Stage", "toalete", 22, 2, 2, 3, 2, "grupuri"),
  util("incarcare-piateta", "Încărcare Piațeta Nibiru", "Piațeta Nibiru", "incarcare", 16, 2, 4, 8, 1, "puncte"),
  util("cashless-nord", "Cashless Acces Nord", "Acces Rapid Nord", "cashless", 15, 2.5, 2, 4, 3, "ghișee"),
  util("garderoba-sud", "Garderobă Acces Sud", "Acces Rapid Sud", "garderoba", 15, 3, 2, 4, 3, "ferestre"),
  util("wc-food-nord", "Toalete Food Corner Nord", "Food Corner Nord", "toalete", 8, 2, 2, 3, 2, "grupuri"),
  util("prim-ajutor-arena", "Prim Ajutor NIBIRU Arena", "NIBIRU Arena", "prim-ajutor", 6, 2, 1, 2, 4, "corturi"),
  util("wc-food-central", "Toalete Food Corner Central", "Food Corner Central", "toalete", 8, 4, 3, 4, 4, "grupuri"),
  util("wc-piateta", "Toalete Piațeta Nibiru", "Piațeta Nibiru", "toalete", 5, 2, 2, 3, 2, "grupuri"),
  util("apa-arena", "Apă NIBIRU Arena", "NIBIRU Arena", "apa", 5, 2.5, 2, 4, 1, "dozatoare"),
  util("wc-fool", "Toalete The Fool", "The Fool Stand-up Comedy", "toalete", 3, 2, 2, 3, 2, "grupuri"),
  util("apa-central", "Apă Central Stage", "NIBIRU Central Stage", "apa", 4, 4, 2, 3, 1, "dozatoare"),
  util("incarcare-est", "Încărcare Food Corner Est", "Food Corner Est", "incarcare", 2, 4, 3, 6, 1, "puncte"),
  util("wc-berarie", "Toalete Berăria Nibiru", "Berăria Nibiru", "toalete", 3, 4, 3, 4, 4, "grupuri"),
  util("apa-berarie", "Apă Berăria Nibiru", "Berăria Nibiru", "apa", 1, 4, 2, 4, 1, "dozatoare"),
];
