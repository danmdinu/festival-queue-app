import { Eyebrow } from "./ui";

const kpis = [
  {
    label: "Precizie",
    value: "Eroare medie ~4% (0–9%)",
    note: "+2,1% · −8,7% · −4,8% · 0,0% pe cele 4 scene de sus",
  },
  {
    label: "Latență",
    value: "<0,1 s GPU / ~2,8 s CPU",
    note: "Determinist 100%: aceeași cifră la fiecare rulare",
  },
  {
    label: "Cost",
    value: "0 €/cadru",
    note: "Offline pe edge, fără API în cloud",
  },
  {
    label: "GDPR",
    value: "GDPR-by-design",
    note: "0 video stocat, 0 biometrie. Ies doar cifre JSON",
  },
];

const steps = [
  {
    n: "1",
    title: "Cameră CCTV 3–4 m",
    text: "1 cameră 4K = 3–4 standuri → ~12–18 din 150+ existente",
  },
  { n: "2", title: "Edge YOLO11x Tiled + ROI", text: "Numără doar în poligonul cozii" },
  { n: "3", title: "Număr L + λ din POS", text: "Coada din imagine, ritmul din casă" },
  { n: "4", title: "W = L / λ → JSON", text: "Legea lui Little, pachet live" },
];

const rows = [
  {
    name: "Precizie și stabilitate",
    edge: "0–9% pe scenele de sus, mereu aceeași cifră",
    vlm: "Supraestimare de 2–6× și oscilație de ~3×",
  },
  {
    name: "Latență",
    edge: "<0,1 s GPU · ~2,8 s CPU",
    vlm: "7,9–12 s în cloud",
  },
  {
    name: "Cost și GDPR",
    edge: "0 €, offline, doar JSON",
    vlm: "API cloud, imaginea pleacă",
  },
];

export function Hero() {
  return (
    <section id="solutie" className="section-anchor mx-auto w-full max-w-6xl px-4 pt-6 pb-2 md:px-6">
      <Eyebrow>Soluția tehnică</Eyebrow>
      <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight md:text-5xl">
        Motorul Tehnic <span className="text-[#ffa0d1]">SlowNib</span>
      </h1>
      <p className="mt-2 max-w-3xl text-base text-white/70">
        Camera de la 3–4 metri numără coada. Casa dă ritmul. Pleacă un JSON, nu imaginea.
      </p>

      <dl className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((item) => (
          <div key={item.label} className="rounded-[24px] border border-[#242424] bg-[#111] px-4 py-3">
            <dt className="font-display text-[12px] font-bold uppercase tracking-[0.12em] text-[#ffa0d1]">
              {item.label}
            </dt>
            <dd className="mt-1 font-mono text-sm text-white">{item.value}</dd>
            <dd className="mt-1 text-xs leading-snug text-white/50">{item.note}</dd>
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

      <div className="mt-3 overflow-hidden rounded-[24px] border border-[#242424]">
        <div className="hidden grid-cols-[1.1fr_1fr_1fr] bg-[#111] px-3 py-2 text-[11px] font-bold uppercase tracking-[0.12em] text-white/45 md:grid">
          <span>Față de Grok 4.3</span>
          <span className="text-[#ffa4d7]">SlowNib Edge</span>
          <span>VLM general</span>
        </div>
        {rows.map((row) => (
          <div key={row.name} className="border-t border-[#242424] bg-black px-3 py-2 text-sm first:border-t-0 md:first:border-t">
            <p className="font-semibold md:hidden">{row.name}</p>
            <p className="text-white/85 md:hidden">
              <span className="text-[#ffa4d7]">Edge. </span>
              {row.edge}
            </p>
            <p className="text-white/55 md:hidden">
              <span className="text-white/40">VLM. </span>
              {row.vlm}
            </p>
            <div className="hidden grid-cols-[1.1fr_1fr_1fr] gap-2 md:grid">
              <span className="font-semibold">{row.name}</span>
              <span className="text-white/85">{row.edge}</span>
              <span className="text-white/55">{row.vlm}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
