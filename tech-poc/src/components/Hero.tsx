import { pipeline } from "../data/benchmarks";
import { Eyebrow } from "./ui";

const pills = [
  { label: "Precizie", value: "0–15% eroare", note: "MAE 11,8% pe setul de referință" },
  { label: "Latență", value: "~2,4–3 s CPU / <0,1 s GPU", note: "Măsurat pe CPU, lângă cameră" },
  { label: "Cost", value: "0 €/cadru offline", note: "Fără apel către un model în cloud" },
  { label: "Privacy", value: "0 video stocat · doar JSON", note: "Imaginea nu părăsește edge-ul" },
];

export function Hero() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 pt-12 pb-4 md:px-6 md:pt-16">
      <Eyebrow>POC tehnic · HACKSTAGE.AI</Eyebrow>
      <h1 className="mt-4 max-w-4xl font-display text-4xl font-extrabold tracking-tight text-white md:text-6xl">
        Motorul Tehnic <span className="text-[#ffa0d1]">SlowNib</span>
      </h1>
      <p className="mt-5 max-w-3xl text-lg leading-relaxed text-white/75">
        Camera Queue Vision Engine pentru NIBIRU. Camera CCTV de la 3–4 metri numără coada, casa de marcat dă
        ritmul, iar legea lui Little spune minutele. În cloud pleacă un JSON scurt.
      </p>

      <dl className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {pills.map((pill) => (
          <div key={pill.label} className="rounded-[24px] border border-[#242424] bg-[#111] px-4 py-4">
            <dt className="font-display text-[13px] font-bold uppercase tracking-[0.12em] text-[#ffa0d1]">
              {pill.label}
            </dt>
            <dd className="mt-2 font-mono text-[15px] leading-snug text-white">{pill.value}</dd>
            <dd className="mt-2 text-sm text-white/55">{pill.note}</dd>
          </div>
        ))}
      </dl>

      <ol className="mt-6 grid gap-2 md:grid-cols-5">
        {pipeline.map((item, index) => (
          <li key={item.step} className="relative rounded-[24px] border border-[#242424] bg-[#0a0a0a] px-4 py-4">
            <span className="font-mono text-xs text-[#c1a5fc]">{item.step}</span>
            <p className="mt-2 font-display text-sm font-bold text-white">{item.title}</p>
            <p className="mt-1 text-sm text-white/55">{item.text}</p>
            {index < pipeline.length - 1 && (
              <span className="absolute top-4 right-3 hidden font-mono text-[#ffa0d1] md:inline" aria-hidden="true">
                →
              </span>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
