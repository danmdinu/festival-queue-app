import { useState } from "react";
import { scenes, sceneById } from "../data/benchmarks";
import { pitchOrder, standIds, tabLabels, titles, vlmLines } from "../data/pitch";
import { sceneUrl } from "../lib/images";
import { roFixed, roundTo, statusColor, waitStatus } from "../lib/format";
import { Eyebrow, StatusBadge } from "./ui";

export function Examples() {
  const first = scenes.find((item) => item.id === pitchOrder[0]);
  const [sceneId, setSceneId] = useState<string>(pitchOrder[0]);
  const [liveL, setLiveL] = useState(first?.edge.L ?? 49);
  const [liveLambda, setLiveLambda] = useState(first?.edge.lambda ?? 2);

  const scene = sceneById(sceneId);
  const atMeasured = liveL === scene.edge.L && liveLambda === scene.edge.lambda;
  const wait = atMeasured ? scene.edge.W : roundTo(liveL / liveLambda, 2);
  const status = atMeasured ? scene.edge.status : waitStatus(wait);
  const packet = {
    stand_id: standIds[scene.id],
    queue_count: liveL,
    lambda_per_min: liveLambda,
    wait_minutes: wait,
    status,
  };

  function select(id: string) {
    const next = sceneById(id);
    setSceneId(id);
    setLiveL(next.edge.L);
    setLiveLambda(next.edge.lambda);
  }

  return (
    <section id="exemple" className="section-anchor mx-auto w-full max-w-6xl px-4 py-6 md:px-6">
      <Eyebrow>Exemple reale</Eyebrow>
      <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight">
        De la cameră la estimarea cozii
      </h2>
      <p className="mt-2 text-sm text-white/70">{titles[scene.id]}</p>

      <div className="mt-3 flex flex-wrap gap-2">
        {pitchOrder.map((id) => {
          const active = id === scene.id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={active}
              onClick={() => select(id)}
              className={`focus-ring rounded-full px-3 py-1.5 text-sm font-semibold ${
                active ? "bg-[#ffa0d1] text-black" : "border border-[#242424] text-white/80"
              }`}
            >
              {tabLabels[id]}
            </button>
          );
        })}
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <Photo
          src={sceneUrl(scene.file)}
          alt={`${titles[scene.id]}, poza originală`}
          caption="Poza originală"
        />
        <Photo
          src={sceneUrl(`det_${scene.file}`)}
          alt={`${titles[scene.id]}, ce numără sistemul, cu chenare pe oameni`}
          caption="Ce numără sistemul (cu chenare pe oameni)"
        />
      </div>
      <p className="mt-2 text-xs text-white/55">
        Verde: om din coadă. Roșu: trecător, nu intră la numărătoare. Galben: zona cozii, fără trecători.
      </p>

      <div className="mt-4 rounded-[24px] border border-[#ff93d9] bg-[#111] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-display text-lg font-extrabold">Ce arată aplicația</p>
          <StatusBadge status={status} />
        </div>
        <div className="mt-3 grid gap-4 sm:grid-cols-3">
          <Metric label="Oameni la coadă" value={String(liveL)} />
          <Metric
            label="Oameni serviți pe minut"
            value={roFixed(liveLambda, 1)}
            hint="de la casă"
          />
          <Metric
            label="Timp estimat de așteptare"
            value={`${roFixed(wait, wait >= 10 ? 1 : 2)} min`}
            color={statusColor[status]}
          />
        </div>
        <p className="mt-3 text-sm text-white/70">
          Exemplu de calcul: [oameni în coadă] ÷ [oameni serviți pe minut] = minute de așteptare.
        </p>
        <p className="mt-2 text-sm leading-snug text-white/70">
          La festivalurile mari plățile sunt cashless (un singur sistem centralizat al organizatorului, nu 60 de
          POS-uri separate). Formula oameni în coadă ÷ ritm de servire = minute funcționează din Ziua 1 și fără
          integrare POS, folosind ritmul mediu măsurat per tip de stand (bar / food).
        </p>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <Slider
            label="Oameni la coadă"
            min={0}
            max={90}
            step={1}
            value={liveL}
            display={String(liveL)}
            onChange={setLiveL}
          />
          <Slider
            label="Oameni serviți pe minut (de la casă)"
            min={0.5}
            max={30}
            step={0.1}
            value={liveLambda}
            display={roFixed(liveLambda, 1)}
            onChange={setLiveLambda}
          />
        </div>

        <p className="mt-4 font-display text-sm font-bold">
          Ce primește aplicația (doar cifre, fără imagini)
        </p>
        <pre className="mt-2 overflow-x-auto rounded-[16px] bg-black p-3 font-mono text-[12px] leading-relaxed text-[#bce7ff]">
          {JSON.stringify(packet, null, 2)}
        </pre>

        {scene.id !== "hackstage-left" && (
          <p className="mt-3 rounded-[16px] border border-[#ff6a6a]/40 bg-[#ff6a6a]/10 px-3 py-2 text-sm text-white/85">
            <span className="font-semibold text-[#ffb4b4]">AI general (Grok), aceeași poză. </span>
            {vlmLines[scene.id]}
          </p>
        )}
      </div>
    </section>
  );
}

function Photo({ src, alt, caption, note }: { src: string; alt: string; caption: string; note?: string }) {
  return (
    <figure className="overflow-hidden rounded-[24px] border border-[#242424] bg-[#111]">
      <img
        src={src}
        alt={alt}
        width={1600}
        height={900}
        decoding="sync"
        style={{ filter: "none", transform: "none" }}
        className="block h-auto w-full bg-[#111]"
      />
      <figcaption className="px-3 py-2 text-sm font-semibold">
        {caption}
        {note ? <span className="mt-0.5 block text-xs font-normal text-white/45">{note}</span> : null}
      </figcaption>
    </figure>
  );
}

function Metric({ label, value, hint, color }: { label: string; value: string; hint?: string; color?: string }) {
  return (
    <div>
      <p className="text-[12px] text-white/50">{label}</p>
      <p className="font-mono text-4xl" style={color ? { color } : undefined}>
        {value}
      </p>
      {hint ? <p className="text-xs text-white/40">{hint}</p> : null}
    </div>
  );
}

function Slider({
  label,
  min,
  max,
  step,
  value,
  display,
  onChange,
}: {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  display: string;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1 flex justify-between text-xs text-white/60">
        <span>{label}</span>
        <span className="font-mono text-[#ffa4d7]">{display}</span>
      </span>
      <input
        className="nibi-range focus-ring"
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={label}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}
