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

/** 15 points in each of the four categories. Wait = queue / rate, all distinct inside a category. */
export const CATALOG: CatalogRow[] = [
  food("nebula-grill", "Nebula Grill", "Food Court Nord", 36, 1.6, 48, 310, 18, 2, 4, 4),
  food("rock-tacos", "Rock Tacos", "Food Court Sud", 30, 1.6, 36, 220, 14, 2, 3, 3),
  food("faleza-pizza", "Faleză Pizza", "Promenadă", 28, 2, 32, 260, 12),
  food("burger-orbit", "Burger Orbit", "Food Court Nord", 24, 2, 46, 280, 12),
  food("wrap-sud", "Wrap Sud", "Food Court Sud", 22, 2, 34, 190, 10),
  food("poke-tent", "Poke Tent", "Plajă", 20, 2, 42, 150, 8, 2, 3, 3),
  food("shaorma-est", "Shaorma Est", "Garden", 18, 2, 30, 240, 8),
  food("paste-luna", "Paste Luna", "Food Court Nord", 16, 2, 38, 130, 6),
  food("fried-chicken", "Fried Chicken", "Main Stage", 14, 2, 36, 210, 6),
  food("sandwich-nord", "Sandwich Nord", "Promenadă", 12, 2, 28, 160, 4, 2, 2, 2),
  food("gyros-plaja", "Gyros Plajă", "Plajă", 10, 2, 32, 120, 3, 2, 2, 2),
  food("burrito-bar", "Burrito Bar", "Garden", 8, 2, 34, 90, 2, 1, 2, 2),
  food("fish-chips", "Fish & Chips", "Faleză", 6, 2, 40, 70, 2, 1, 2, 2),
  food("veggie-bowl", "Veggie Bowl", "Food Court Sud", 4, 2, 36, 55, 1, 1, 2, 2),
  food("hotdog-main", "Hotdog Main", "Main Stage", 2, 2, 24, 40, 1, 1, 2, 1),

  bar("main-stage-bar", "Main Stage Bar", "Main Stage", 32, 1.6, 28, 480, 20, 3, 5, 5),
  bar("neon-highball", "Neon Highball", "Nebula Tent", 24, 1.6, 36, 210, 14, 2, 3, 3),
  bar("draft-sud", "Draft Sud", "Food Court Sud", 20, 2, 22, 360, 10),
  bar("cocktail-nord", "Cocktail Nord", "Promenadă", 16, 2, 42, 140, 8),
  bar("beach-bar", "Beach Bar", "Plajă", 14, 2, 30, 190, 6, 2, 3, 2),
  bar("garden-bar", "Garden Bar", "Garden", 12, 2, 26, 170, 6),
  bar("sunset-tap", "Sunset Tap", "Faleză", 10, 2, 24, 150, 4),
  bar("wine-tent", "Wine Tent", "Garden", 8, 2, 38, 80, 3, 1, 2, 2),
  bar("spritz-plaja", "Spritz Plajă", "Plajă", 6, 2, 32, 95, 2, 1, 2, 2),
  bar("lager-house", "Lager House", "Food Court Nord", 8, 4, 20, 220, 2, 2, 3, 3),
  bar("gin-corner", "Gin Corner", "Promenadă", 6, 4, 40, 60, 1, 1, 2, 2),
  bar("rum-shack", "Rum Shack", "Plajă", 4, 4, 34, 50, 1, 1, 2, 2),
  bar("zero-proof", "Zero Proof", "Garden", 3, 4, 28, 35, 1, 1, 2, 1),
  bar("vip-bar", "VIP Bar", "Acces VIP", 2, 4, 48, 40, 1, 1, 2, 2),
  bar("pier-bar", "Pier Bar", "Faleză", 1, 4, 26, 25, 1, 1, 2, 1),

  gate("intrare-sud", "Intrare Principală Sud", "Intrare sud", 48, 2, 4, 8, 6),
  gate("poarta-nord", "Poarta Nord", "Intrare", 36, 3, 4, 6, 8),
  gate("checkin-a", "Check-in Brățări A", "Intrare sud", 20, 2, 3, 6, 5),
  gate("poarta-est", "Poarta Est", "Intrare est", 16, 2, 2, 4, 4),
  gate("acces-vip", "Acces VIP & Presă", "Acces VIP", 12, 2, 1, 2, 2),
  gate("poarta-vest", "Poarta Vest", "Intrare vest", 10, 2, 2, 4, 3),
  gate("intrare-promenada", "Intrare Promenadă", "Promenadă", 8, 2, 2, 3, 3),
  gate("poarta-faleza", "Poarta Faleză", "Faleză", 6, 2, 1, 3, 2),
  gate("checkin-b", "Check-in Brățări B", "Intrare nord", 8, 4, 2, 4, 3),
  gate("poarta-plaja", "Poarta Plajă", "Intrare plajă", 6, 4, 2, 3, 3),
  gate("acces-artisti", "Acces Artiști", "Backstage", 4, 4, 1, 2, 2),
  gate("poarta-camping", "Poarta Camping", "Camping", 3, 4, 1, 2, 2),
  gate("acces-staff", "Acces Staff", "Backstage", 2, 4, 1, 2, 2),
  gate("poarta-dune", "Poarta Dune", "Dune", 2, 5, 1, 2, 2),
  gate("intrare-nebula", "Intrare Nebula", "Nebula Tent", 1, 4, 1, 2, 1),

  util("toalete-main-stage", "Toalete Zona Main Stage", "Main Stage", "toalete", 40, 2, 2, 4, 3, "grupuri"),
  util("toalete-nord", "Toalete Nord", "Food Court Nord", "toalete", 22, 2, 2, 3, 2, "grupuri"),
  util("incarcare-nord", "Încărcare Nord", "Food Court Nord", "incarcare", 16, 2, 4, 8, 1, "puncte"),
  util("topup-nord", "Punct Top-Up Nord", "Intrare nord", "cashless", 15, 2.5, 2, 4, 3, "ghișee"),
  util("garderoba-est", "Garderobă Est", "Intrare est", "garderoba", 15, 3, 2, 4, 3, "ferestre"),
  util("toalete-sud", "Toalete Sud", "Food Court Sud", "toalete", 8, 2, 2, 3, 2, "grupuri"),
  util("prim-ajutor", "Prim Ajutor Central", "Piața centrală", "prim-ajutor", 6, 2, 1, 2, 4, "corturi"),
  util("cashless-plaza", "Cashless Plaza", "Piața centrală", "cashless", 8, 4, 3, 4, 4, "ghișee"),
  util("toalete-garden", "Toalete Garden", "Garden", "toalete", 5, 2, 2, 3, 2, "grupuri"),
  util("apa-food", "Apă Food Court", "Food Court Sud", "apa", 5, 2.5, 2, 4, 1, "dozatoare"),
  util("toalete-plaja", "Toalete Plajă", "Plajă", "toalete", 3, 2, 2, 3, 2, "grupuri"),
  util("apa-plaja", "Stație Apă Plajă", "Plajă", "apa", 4, 4, 2, 3, 1, "dozatoare"),
  util("incarcare-plaja", "Încărcare Plajă", "Plajă", "incarcare", 2, 4, 3, 6, 1, "puncte"),
  util("toalete-food-court", "Toalete Food Court", "Food Court", "toalete", 3, 4, 3, 4, 4, "grupuri"),
  util("apa-main", "Apă Main Stage", "Main Stage", "apa", 1, 4, 2, 4, 1, "dozatoare"),
];
