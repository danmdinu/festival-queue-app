import { Eyebrow } from "./ui";

const cases = [
  {
    title: "Trecători în jur",
    image: "/scenes/e_food_truck.jpg",
    alt: "Food truck de sus, coadă scurtă",
    fact: "Fără ROI: 20. Cu ROI: 6, exact cât manualul. La NIBIRU Food Zi, 29 de oameni stau în afara poligonului.",
    fix: "Poligon desenat o dată, la montarea camerei.",
  },
  {
    title: "Nivelul ochilor",
    image: "/scenes/front_d_nivel_ochi.jpg",
    alt: "Coadă filmată de la 1,7 metri",
    fact: "După 3–4 oameni nu se mai vede coada. VLM spune 48, vizibili sunt ~16. La Trenta Pizza, factorii de ocluzie au fost 2,6× și 2,9×, nevalidați.",
    fix: "CCTV la 3–4 m, de sus, plus un factor de calibrare per cameră.",
  },
  {
    title: "Noapte și seară",
    image: "/scenes/nibiru_4_food_noapte.jpg",
    alt: "Coadă de mâncare noaptea, de sus",
    fact: "Food Noapte: 17 din 17, eroare 0,0%. Bilete Seară: 21 față de ~23, eroare −8,7%.",
    fix: "Același detector, fără un model separat de noapte.",
  },
  {
    title: "Coadă în mulțime",
    image: "/scenes/front_a_bar_markere.jpg",
    alt: "Bar de sus, culoar și public în fundal",
    fact: "VLM numără tot publicul: 115, față de ~20 pe culoar.",
    fix: "ROI ține doar culoarul: 18 detectați.",
  },
  {
    title: "Aglomerație extremă",
    image: "",
    alt: "",
    fact: "Ploaie, noapte, ~250–350 de oameni. YOLO găsește 30–58. VLM spune 380, fără verificare.",
    fix: "Semnal de densitate mare. Harta de densitate nu e măsurată aici, deci nu dăm o cifră.",
  },
  {
    title: "λ se schimbă",
    image: "/scenes/nibiru_3_food_zi.jpg",
    alt: "Coadă la mâncare, zi, de sus",
    fact: "20 de oameni la food (λ 1,8) înseamnă 11,1 min. Aceiași 20 la intrare (λ 25) înseamnă 0,8 min.",
    fix: "λ vine live din POS sau din scanere, nu din poză.",
  },
];

export function CornerCases() {
  return (
    <section id="cazuri" className="section-anchor mx-auto w-full max-w-6xl px-4 pt-4 pb-10 md:px-6">
      <Eyebrow>Cazuri limită</Eyebrow>
      <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight">Ce am testat deja</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cases.map((item) => (
          <article key={item.title} className="overflow-hidden rounded-[24px] border border-[#242424] bg-[#111]">
            {item.image ? (
              <img src={item.image} alt={item.alt} className="aspect-video w-full object-cover" />
            ) : (
              <div className="grid aspect-video place-items-center bg-[#0a0a0a] px-4 text-center font-mono text-sm text-[#ddbb63]">
                30–58 din ~250–350
              </div>
            )}
            <div className="p-4">
              <h3 className="font-display text-lg font-extrabold">{item.title}</h3>
              <p className="mt-2 text-sm leading-snug text-white/75">{item.fact}</p>
              <p className="mt-2 text-sm leading-snug text-[#ffa4d7]">{item.fix}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
