import { Eyebrow } from "./ui";

const kpis = [
  {
    label: "Cât de aproape",
    value: "Eroare medie ~4% (0–9%)",
    note: "pe camerele montate sus (3–4 m)",
  },
  {
    label: "Cât de repede",
    value: "Rezultat sub 0,1 secunde",
    note: "același rezultat exact la fiecare rulare",
  },
  {
    label: "Câte camere",
    value: "1 cameră = 3–4 standuri",
    note: "folosim ~12–18 din cele 150+ camere existente",
  },
];

const steps = [
  { n: "1", title: "Camera existentă de sus", text: "Deja montată, la 3–4 metri" },
  { n: "2", title: "Numărăm doar oamenii din coadă", text: "Trecătorii de lângă nu intră" },
  { n: "3", title: "Combinăm cu ritmul de la casă", text: "Câți oameni sunt serviți pe minut" },
  { n: "4", title: "Afișăm minutele de așteptare", text: "Un număr simplu, chiar acum" },
];

export function Hero() {
  return (
    <section id="solutie" className="section-anchor mx-auto w-full max-w-6xl px-4 pt-5 pb-1 md:px-6">
      <Eyebrow>SlowNib</Eyebrow>
      <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight md:text-5xl">
        De la cameră la estimarea cozii
      </h1>
      <p className="mt-2 max-w-3xl text-base text-white/75">
        Luăm camera de festival deja montată și ritmul de la casă, apoi spunem câte minute se așteaptă la coadă.
      </p>

      <dl className="mt-4 grid gap-2 md:grid-cols-3">
        {kpis.map((item) => (
          <div key={item.label} className="rounded-[24px] border border-[#242424] bg-[#111] px-4 py-3">
            <dt className="font-display text-[12px] font-bold uppercase tracking-[0.12em] text-[#ffa0d1]">
              {item.label}
            </dt>
            <dd className="mt-1 text-sm font-semibold text-white">{item.value}</dd>
            <dd className="mt-1 text-xs leading-snug text-white/55">{item.note}</dd>
          </div>
        ))}
      </dl>

      <ol className="mt-3 grid gap-2 md:grid-cols-4">
        {steps.map((step) => (
          <li key={step.n} className="rounded-[20px] border border-[#242424] bg-[#0a0a0a] px-3 py-3">
            <p className="font-mono text-xs text-[#c1a5fc]">{step.n}</p>
            <p className="mt-1 text-sm font-semibold">{step.title}</p>
            <p className="mt-1 text-xs leading-snug text-white/50">{step.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
