import { useState } from "react";
import { plazaStands, type PlazaStand } from "../data/benchmarks";
import { roFixed, statusColor } from "../lib/format";
import { Eyebrow, Section, StatusBadge } from "./ui";

const layout: Record<string, { points: string; labelAt: [number, number]; stand: [number, number] }> = {
  "bar-nord": { points: "78,168 300,184 328,318 64,304", labelAt: [180, 246], stand: [86, 108] },
  burger: { points: "672,184 922,168 936,304 700,318", labelAt: [800, 246], stand: [690, 108] },
  pizza: { points: "78,352 328,366 300,500 64,486", labelAt: [180, 430], stand: [86, 512] },
  cashless: { points: "700,366 936,352 922,486 672,500", labelAt: [800, 430], stand: [690, 512] },
};

export function MultiRoi() {
  const [activeId, setActiveId] = useState(plazaStands[0].id);
  const active = plazaStands.find((stand) => stand.id === activeId) ?? plazaStands[0];

  return (
    <Section id="multi-roi">
      <Eyebrow>O cameră, patru cozi</Eyebrow>
      <h2 className="mt-3 max-w-3xl font-display text-3xl font-extrabold tracking-tight md:text-4xl">
        1 cameră 4K acoperă 3–4 standuri
      </h2>
      <p className="mt-4 max-w-3xl text-white/75">
        Aceeași imagine 4K poate ține mai multe poligoane. Fiecare poligon are propriul număr și propriul timp de
        așteptare. Cifrele de mai jos sunt măsurate pe scene separate și puse pe o singură schemă, ca să se vadă
        acoperirea, nu ca și cum ar fi ieșit toate dintr-un singur cadru.
      </p>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.7fr)]">
        <div className="rounded-[24px] border border-[#242424] bg-[#0a0a0a] p-3 md:p-4">
          <svg viewBox="0 0 1000 640" className="h-auto w-full" role="img" aria-label="Piață de festival văzută de o cameră 4K, cu patru zone de coadă">
            <defs>
              <radialGradient id="plazaGlow" cx="50%" cy="18%" r="70%">
                <stop offset="0%" stopColor="#c1a5fc" stopOpacity="0.28" />
                <stop offset="55%" stopColor="#ffa0d1" stopOpacity="0.05" />
                <stop offset="100%" stopColor="#000" stopOpacity="0" />
              </radialGradient>
            </defs>
            <rect width="1000" height="640" rx="28" fill="#050505" />
            <rect width="1000" height="640" rx="28" fill="url(#plazaGlow)" />
            <path d="M500 78 L70 590 L930 590 Z" fill="#bce7ff" opacity="0.06" />
            <path d="M500 78 L70 590" fill="none" stroke="#bce7ff" strokeOpacity="0.35" />
            <path d="M500 78 L930 590" fill="none" stroke="#bce7ff" strokeOpacity="0.35" />
            <circle cx="500" cy="58" r="16" fill="#111" stroke="#ffa0d1" strokeWidth="2" />
            <text x="500" y="42" textAnchor="middle" fill="#ffa0d1" fontSize="12" fontFamily="Inter Tight, sans-serif" fontWeight="700">
              CCTV 4K · 3–4 m
            </text>

            {plazaStands.map((stand) => {
              const box = layout[stand.id];
              const selected = stand.id === active.id;
              const color = statusColor[stand.status];
              return (
                <g
                  key={stand.id}
                  role="button"
                  tabIndex={0}
                  aria-pressed={selected}
                  aria-label={`${stand.name}, ${stand.L} persoane, ${roFixed(stand.W, 1)} minute`}
                  className="cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ffa0d1]"
                  onClick={() => setActiveId(stand.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setActiveId(stand.id);
                    }
                  }}
                >
                  <rect
                    x={box.stand[0]}
                    y={box.stand[1]}
                    width="220"
                    height="46"
                    rx="14"
                    fill="#111"
                    stroke={selected ? "#ffa0d1" : "#242424"}
                    strokeWidth="2"
                  />
                  <text
                    x={box.stand[0] + 110}
                    y={box.stand[1] + 29}
                    textAnchor="middle"
                    fill="#fff"
                    fontSize="14"
                    fontFamily="Inter Tight, sans-serif"
                    fontWeight="700"
                  >
                    {stand.name}
                  </text>
                  <polygon
                    points={box.points}
                    fill={color}
                    opacity={selected ? 0.38 : 0.18}
                    stroke={selected ? "#ffa0d1" : "#ddbb63"}
                    strokeWidth={selected ? 3 : 2}
                  />
                  <text
                    x={box.labelAt[0]}
                    y={box.labelAt[1]}
                    textAnchor="middle"
                    fill="#fff"
                    fontSize="22"
                    fontFamily="Geist Mono, monospace"
                  >
                    {stand.L}
                  </text>
                  <text
                    x={box.labelAt[0]}
                    y={box.labelAt[1] + 20}
                    textAnchor="middle"
                    fill="#fff"
                    opacity="0.75"
                    fontSize="12"
                    fontFamily="Space Grotesk, sans-serif"
                  >
                    {roFixed(stand.W, 1)} min
                  </text>
                </g>
              );
            })}
          </svg>
          <p className="px-2 pt-2 text-xs text-white/45">
            Apasă un poligon. Galbenul este zona cozii, iar culoarea de umplere urmează pragul: verde sub 5 minute,
            galben între 5 și 10, roșu de la 10 în sus.
          </p>
        </div>

        <div className="space-y-4">
          <StandPanel stand={active} />
          <div className="rounded-[24px] border border-[#ff93d9] bg-[#111] p-5">
            <p className="font-display text-[13px] font-bold uppercase tracking-[0.12em] text-[#ffa0d1]">
              Dimensionare de festival
            </p>
            <p className="mt-3 font-display text-3xl font-extrabold leading-tight">
              1 cameră 4K = 3–4 standuri
            </p>
            <p className="mt-3 text-sm leading-relaxed text-white/75">
              Pentru tot site-ul ajung circa 12–18 camere, alese din cele peste 150 de camere CCTV deja montate. Nu
              se cumpără camere noi.
            </p>
          </div>
        </div>
      </div>
    </Section>
  );
}

function StandPanel({ stand }: { stand: PlazaStand }) {
  return (
    <article className="rounded-[24px] border border-[#242424] bg-[#111] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-2xl font-extrabold">{stand.name}</h3>
        <StatusBadge status={stand.status} />
      </div>
      <dl className="mt-4 grid grid-cols-3 gap-3">
        <div>
          <dt className="text-[11px] uppercase tracking-[0.12em] text-white/45">L</dt>
          <dd className="font-mono text-2xl">{stand.L}</dd>
        </div>
        <div>
          <dt className="text-[11px] uppercase tracking-[0.12em] text-white/45">λ</dt>
          <dd className="font-mono text-2xl">{roFixed(stand.lambda, stand.lambda % 1 === 0 ? 0 : 1)}</dd>
        </div>
        <div>
          <dt className="text-[11px] uppercase tracking-[0.12em] text-white/45">W</dt>
          <dd className="font-mono text-2xl">{roFixed(stand.W, 1)}</dd>
        </div>
      </dl>
      <p className="mt-3 text-sm text-white/70">{stand.lambdaNote}</p>
      <p className="mt-2 text-sm text-white/50">{stand.source}</p>
    </article>
  );
}
