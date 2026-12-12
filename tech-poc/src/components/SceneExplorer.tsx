import { useState } from "react";
import { sceneGroups, scenes, VLM_PROMPT, type Scene } from "../data/benchmarks";
import { roFixed } from "../lib/format";
import { CompareSlider } from "./CompareSlider";
import { Eyebrow, Pill, Section, StatusBadge } from "./ui";

export function SceneExplorer() {
  const [sceneId, setSceneId] = useState(scenes[0].id);
  const [privacyBlur, setPrivacyBlur] = useState(true);
  const scene = scenes.find((item) => item.id === sceneId) ?? scenes[0];

  function selectScene(id: string) {
    const next = scenes.find((item) => item.id === id);
    setSceneId(id);
    if (next?.gdpr) setPrivacyBlur(true);
  }

  return (
    <Section id="benchmark">
      <Eyebrow>Explorator de scene</Eyebrow>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <h2 className="max-w-3xl font-display text-3xl font-extrabold tracking-tight md:text-4xl">
          YOLO11x Tiled + ROI față de VLM general
        </h2>
        <p className="max-w-md text-sm text-white/60">
          Grok / grok-4.3, două rulări identice pe fiecare cadru. Temperatură implicită, fără ROI și fără schemă.{" "}
          {scene.angle}.
        </p>
      </div>

      <div className="mt-8 space-y-4">
        {sceneGroups.map((group) => (
          <div key={group.id}>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-white/45">{group.label}</p>
            <div className="flex flex-wrap gap-2">
              {scenes
                .filter((item) => item.group === group.id)
                .map((item) => (
                  <Pill key={item.id} active={item.id === scene.id} onClick={() => selectScene(item.id)}>
                    {item.label}
                  </Pill>
                ))}
            </div>
          </div>
        ))}
      </div>

      <p className="mt-6 rounded-[24px] border border-[#ff6a6a]/40 bg-[#ff6a6a]/10 px-5 py-4 text-sm leading-relaxed text-white/90">
        {scene.highlight}
      </p>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <div>
          <CompareSlider
            rawSrc={`/scenes/${scene.file}.jpg`}
            detSrc={`/scenes/det_${scene.file}.jpg`}
            rawAlt={`${scene.label}, cadru original`}
            detAlt={`${scene.label}, detecție YOLO11x cu ROI`}
            width={scene.width}
            height={scene.height}
            blur={scene.gdpr && privacyBlur}
          />
          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-white/70">
            <Legend swatch="bg-[#74ca3b]" text="Verde: în ROI, intră în număr" />
            <Legend swatch="bg-[#ff6a6a]" text="Roșu: în afara ROI, exclus" />
            <Legend swatch="bg-[#ddbb63]" text="Galben: poligonul cozii" />
          </div>
          {scene.gdpr && (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <span className="rounded-full border border-[#ffa0d1] bg-[#111] px-3 py-1 text-[12px] font-bold uppercase tracking-[0.12em] text-[#ffa0d1]">
                {privacyBlur ? "Blur GDPR activ" : "Blur oprit · inspecție"}
              </span>
              <button
                type="button"
                className="focus-ring rounded-full border border-[#ff93d9] px-4 py-2 text-sm font-semibold text-[#ffa4d7]"
                aria-pressed={!privacyBlur}
                onClick={() => setPrivacyBlur((value) => !value)}
              >
                {privacyBlur ? "Arată cadrul anonim" : "Reactivează blur GDPR"}
              </button>
              <p className="basis-full text-sm text-white/55">
                Captură reală de la Hackstage. Fișierul din prototip este deja încețoșat, fără fețe. Blurul de pe ecran pornește implicit, peste imagine.
                În sistemul real, de pe edge pleacă doar numărul.
              </p>
            </div>
          )}
        </div>

        <div className="grid gap-3">
          <ManualCard scene={scene} />
          <EdgeCard scene={scene} />
          <VlmCard scene={scene} />
        </div>
      </div>

      <details className="mt-6 rounded-[24px] border border-[#242424] bg-[#0a0a0a] px-5 py-4">
        <summary className="cursor-pointer font-semibold text-white">Promptul exact, pentru ambele rulări</summary>
        <p className="mt-3 text-sm leading-relaxed text-white/75">{VLM_PROMPT}</p>
      </details>
    </Section>
  );
}

function Legend({ swatch, text }: { swatch: string; text: string }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-[#242424] bg-[#111] px-3 py-1">
      <span className={`size-2 rounded-full ${swatch}`} />
      {text}
    </span>
  );
}

function ManualCard({ scene }: { scene: Scene }) {
  return (
    <article className="rounded-[24px] border border-[#bce7ff]/30 bg-[#111] p-4">
      <p className="font-display text-[13px] font-bold uppercase tracking-[0.12em] text-[#bce7ff]">
        Manual (referință)
      </p>
      <p className="mt-2 font-mono text-3xl text-white">{scene.manual.value}</p>
      <ul className="mt-2 space-y-1 text-sm text-white/70">
        {scene.manual.lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </article>
  );
}

function EdgeCard({ scene }: { scene: Scene }) {
  const edge = scene.edge;
  return (
    <article className="rounded-[24px] border border-[#ff93d9] bg-[#111] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-display text-[13px] font-bold uppercase tracking-[0.12em] text-[#ffa0d1]">
          SlowNib Edge · YOLO11x Tiled + ROI
        </p>
        <StatusBadge status={edge.status} />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <Stat label="În ROI" value={String(edge.inRoi)} />
        <Stat label="În afara ROI" value={String(edge.outsideRoi)} />
        <Stat label="L folosit" value={String(edge.L)} />
        <Stat label="W = L / λ" value={`${roFixed(edge.W, 1)} min`} />
      </div>
      <p className="mt-3 font-mono text-xs leading-relaxed text-[#c1a5fc]">{edge.methodLine}</p>
      <ul className="mt-3 space-y-1 text-sm text-white/75">
        <li>Determinist: același număr la fiecare rulare.</li>
        <li>
          Latență: {roFixed(edge.latencyS, 2)} s. {edge.latencyNote}
        </li>
        <li>Cost: 0 €/cadru.</li>
        <li>
          λ = {roFixed(edge.lambda, edge.lambda % 1 === 0 ? 0 : 1)}/min · {edge.lambdaNote}
        </li>
        <li>
          Calibrare {roFixed(edge.calibration, edge.calibration % 1 === 0 ? 2 : 1)}×. {edge.calibrationNote}
        </li>
      </ul>
    </article>
  );
}

function VlmCard({ scene }: { scene: Scene }) {
  return (
    <article className="rounded-[24px] border border-[#242424] bg-[#0a0a0a] p-4">
      <p className="font-display text-[13px] font-bold uppercase tracking-[0.12em] text-white/70">
        VLM general · Grok / grok-4.3
      </p>
      <p className="mt-1 text-xs text-white/45">Două rulări pe cadrul exact. Latență măsurată: 7,94–11,97 s pe tot setul.</p>
      <div className="mt-3 grid gap-3">
        {scene.vlm.map((run) => (
          <div key={run.run} className="rounded-[20px] border border-[#242424] bg-[#111] p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold">Rularea {run.run}</p>
              <p className="font-mono text-xs text-[#ddbb63]">{roFixed(run.latencyS, 2)} s</p>
            </div>
            <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-white/85">{run.response}</p>
          </div>
        ))}
      </div>
      {scene.structured && (
        <p className="mt-3 text-sm leading-relaxed text-white/60">
          Citire structurată separată: {scene.structured.count} persoane (interval {scene.structured.range[0]}–
          {scene.structured.range[1]}), latență {roFixed(scene.structured.latencyS, 1)} s. {scene.structured.note}
        </p>
      )}
    </article>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-[0.12em] text-white/45">{label}</p>
      <p className="font-mono text-2xl text-white">{value}</p>
    </div>
  );
}
