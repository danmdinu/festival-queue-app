import { sceneUrl } from "../lib/images";
import { Eyebrow } from "./ui";

const cases = [
  {
    title: "Trecători prin fața cozii",
    image: sceneUrl("e_food_truck"),
    alt: "Food truck văzut de sus, cu o coadă scurtă",
    note: "Poză făcută pentru test, nu o filmare de la festival.",
    fact: "Fără zona cozii, sistemul numără 20 de oameni în loc de 6. La mâncare, ziua, mai lasă pe dinafară 29 de trecători.",
    fix: "Desenăm o dată zona cozii, la fiecare stand.",
  },
  {
    title: "Cameră pusă prea jos (la nivelul ochilor)",
    image: sceneUrl("front_d_nivel_ochi"),
    alt: "Poză de test cu o coadă văzută de la înălțimea ochilor",
    note: "Poză făcută pentru test, nu o filmare de la festival.",
    fact: "După primii 3–4 oameni, restul se acoperă. AI-ul general spune 48, deși se văd cam 16. Camera de test era la nivelul ochilor, așa că am aplicat un factor de corecție. La montaj corect (3–4 m) corecția nu mai e necesară.",
    fix: "Camera se pune sus, la 3–4 metri, și se ajustează o dată pentru acea cameră.",
  },
  {
    title: "Noaptea și la lumină slabă",
    image: sceneUrl("nibiru_4_food_noapte"),
    alt: "Coadă la mâncare, noaptea, văzută de sus",
    fact: "Noaptea la mâncare: 17 din 17, diferență 0%. Seara la bilete: 21 față de ~23, diferență −8,7%.",
    fix: "Același sistem, și seara, și noaptea.",
  },
  {
    title: "Coadă lipită de mulțime",
    image: sceneUrl("front_a_bar_markere"),
    alt: "Poză de test cu un bar văzut de sus, culoar și mulțime în jur",
    note: "Poză făcută pentru test, nu o filmare de la festival.",
    fact: "AI-ul general numără toată mulțimea: 115, față de ~20 pe culoar.",
    fix: "Zona cozii ține doar culoarul: 18 oameni.",
  },
  {
    title: "Aglomerație foarte mare",
    image: "",
    alt: "",
    fact: "Ploaie, noapte, cam 250–350 de oameni. Sistemul nostru găsește 30–58. AI-ul general spune 380, și nimeni nu poate verifica.",
    fix: "Aici spunem doar că e foarte aglomerat. Nu dăm un număr pe care nu l-am măsurat.",
  },
  {
    title: "Standuri cu viteze diferite de servire",
    image: sceneUrl("nibiru_3_food_zi"),
    alt: "Coadă la mâncare, ziua, văzută de sus",
    fact: "20 de oameni la mâncare înseamnă 11,1 minute. Aceiași 20 la intrare înseamnă 0,8 minute.",
    fix: "Ritmul vine de la casă, nu îl ghicim din poză.",
  },
];

export function CornerCases() {
  return (
    <section id="cazuri" className="section-anchor mx-auto w-full max-w-6xl px-4 pt-2 pb-10 md:px-6">
      <Eyebrow>Deja verificate</Eyebrow>
      <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight">
        Situații dificile pe care le-am testat deja
      </h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cases.map((item) => (
          <article key={item.title} className="overflow-hidden rounded-[24px] border border-[#242424] bg-[#111]">
            {item.image ? (
              <img src={item.image} alt={item.alt} width={1280} height={720} className="block h-auto w-full" />
            ) : (
              <div className="grid aspect-video place-items-center bg-[#0a0a0a] px-4 text-center text-sm text-[#ddbb63]">
                30–58 din ~250–350
              </div>
            )}
            <div className="p-4">
              <h3 className="font-display text-lg font-extrabold">{item.title}</h3>
              {item.note ? <p className="mt-1 text-xs text-white/45">{item.note}</p> : null}
              <p className="mt-2 text-sm leading-snug text-white/75">{item.fact}</p>
              <p className="mt-2 text-sm leading-snug text-[#ffa4d7]">{item.fix}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
