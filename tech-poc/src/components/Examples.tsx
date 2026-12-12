import { useState } from "react";
import { scenes, sceneById } from "../data/benchmarks";
import { errorLabels, pitchOrder, standIds, tabLabels, titles, vlmLines } from "../data/pitch";
import { roFixed, roundTo, statusColor, waitStatus } from "../lib/format";
import { Eyebrow, StatusBadge } from "./ui";

export function Examples() {
  const [sceneId, setSceneId] = useState<string>(pitchOrder[0]);
  const [showDet, setShowDet] = useState(false);
  const [blur, setBlur] = useState(true);
  const [liveL, setLiveL] = useState(scenes.find((item) => item.id === pitchOrder[0])?.edge.L ?? 49);
  const [liveLambda, setLiveLambda] = useState(scenes.find((item) => item.id === pitchOrder[0])?.edge.lambda ?? 2);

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
    setShowDet(false);
    setBlur(next.gdpr);
    setLiveL(next.edge.L);
    setLiveLambda(next.edge.lambda);
  }

  function revealBoxes() {
    setShowDet(true);
    setBlur(false);
  }

  const src = `/scenes/${showDet ? `det_${scene.file}` : scene.file}.jpg`;

  return (
    <section id="exemple" className="section-anchor mx-auto w-full max-w-6xl px-4 py-8 md:px-6">
      <Eyebrow>Exemple input → output</Eyebrow>
      <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight">De la cadru la JSON</h2>

      <div className="mt-4 flex flex-wrap gap-2">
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

      <p className="mt-3 text-sm text-white/60">
        {scene.group === "hackstage" ? "Hackstage Live · " : "NIBIRU, de sus · "}
        {titles[scene.id]}
        {errorLabels[scene.id] ? ` · eroare ${errorLabels[scene.id]}` : ""}
      </p>

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
        <div className="rounded-[24px] border border-[#242424] bg-[#111] p-3">
          <p className="px-1 pb-2 font-display text-[12px] font-bold uppercase tracking-[0.12em] text-[#bce7ff]">
            Input
          </p>
          <div className="relative aspect-video overflow-hidden rounded-[20px] bg-black">
            <img
              src={src}
              alt={
                blur
                  ? `${titles[scene.id]}, cadru anonimizat și încețoșat`
                  : `${titles[scene.id]}, ${showDet ? "detecție YOLO11x cu ROI" : "cadru anonimizat"}`
              }
              width={scene.width}
              height={scene.height}
              className={`h-full w-full object-cover ${blur ? "scale-110 blur-2xl" : ""}`}
            />
            {blur && (
              <span className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-[#ffa0d1] bg-black/80 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#ffa0d1]">
                Privacy Blur · GDPR
              </span>
            )}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              className={`focus-ring rounded-full px-3 py-1.5 text-sm font-semibold ${
                !showDet ? "bg-[#ffa0d1] text-black" : "border border-[#242424]"
              }`}
              onClick={() => setShowDet(false)}
            >
              Cadru original
            </button>
            <button
              type="button"
              className={`focus-ring rounded-full px-3 py-1.5 text-sm font-semibold ${
                showDet ? "bg-[#ffa0d1] text-black" : "border border-[#242424]"
              }`}
              onClick={() => setShowDet(true)}
            >
              Detecție YOLO11x + ROI
            </button>
            {scene.gdpr && (
              <button
                type="button"
                className="focus-ring rounded-full border border-[#ff93d9] px-3 py-1.5 text-sm font-semibold text-[#ffa4d7]"
                onClick={() => (blur ? revealBoxes() : setBlur(true))}
              >
                {blur ? "Arată detecția" : "Blur GDPR"}
              </button>
            )}
          </div>
          <div className="mt-3 flex flex-wrap gap-2 text-xs text-white/70">
            <Tag text={scene.angle} />
            <Tag text={`ROI: ${scene.edge.inRoi} înăuntru · ${scene.edge.outsideRoi} excluși`} />
            <Tag text={`λ ${roFixed(scene.edge.lambda, scene.edge.lambda % 1 === 0 ? 0 : 1)}/min · ${scene.edge.lambdaNote}`} />
          </div>
          {scene.gdpr && (
            <p className="mt-2 px-1 text-xs text-white/45">
              Fișierul este deja încețoșat. Butonul arată doar cutiile de detecție. În sistemul real pleacă doar
              numărul.
            </p>
          )}
        </div>

        <div className="rounded-[24px] border border-[#ff93d9] bg-[#111] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-display text-[12px] font-bold uppercase tracking-[0.12em] text-[#ffa0d1]">Output</p>
            <StatusBadge status={status} />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <div>
              <p className="text-[11px] uppercase tracking-[0.12em] text-white/45">L persoane în coadă</p>
              <p className="font-mono text-5xl">{liveL}</p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.12em] text-white/45">W minute</p>
              <p className="font-mono text-5xl" style={{ color: statusColor[status] }}>
                {roFixed(wait, wait >= 10 ? 1 : 2)}
              </p>
            </div>
          </div>
          <p className="mt-2 text-sm text-white/65">
            În ROI {scene.edge.inRoi}. Excluși în afara poligonului: {scene.edge.outsideRoi}.
            {scene.edge.calibration !== 1
              ? ` Calibrare ${roFixed(scene.edge.calibration, 1)}× → L ${scene.edge.L}.`
              : ` Eroare față de manual: ${errorLabels[scene.id] ?? "—"}.`}
          </p>

          <div className="mt-4 space-y-3">
            <Slider
              label="L"
              min={0}
              max={90}
              step={1}
              value={liveL}
              display={String(liveL)}
              onChange={setLiveL}
            />
            <Slider
              label="λ / min"
              min={0.5}
              max={30}
              step={0.1}
              value={liveLambda}
              display={roFixed(liveLambda, 1)}
              onChange={setLiveLambda}
            />
          </div>
          <p className="mt-2 font-mono text-xs text-[#c1a5fc]">
            W = {liveL} / {roFixed(liveLambda, 1)} = {roFixed(wait, 2)} min
          </p>

          <pre className="mt-3 overflow-x-auto rounded-[16px] bg-black p-3 font-mono text-[12px] leading-relaxed text-[#bce7ff]">
            {JSON.stringify(packet, null, 2)}
          </pre>

          <p className="mt-3 rounded-[16px] border border-[#ff6a6a]/40 bg-[#ff6a6a]/10 px-3 py-2 text-sm text-white/85">
            <span className="font-semibold text-[#ffb4b4]">Grok 4.3, același cadru. </span>
            {vlmLines[scene.id]}
          </p>
        </div>
      </div>
    </section>
  );
}

function Tag({ text }: { text: string }) {
  return <span className="rounded-full border border-[#242424] bg-[#0a0a0a] px-3 py-1">{text}</span>;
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
