import { useMemo, useState } from "react";
import { lambdaPresets } from "../data/benchmarks";
import { roFixed, roundTo, statusColor, waitStatus } from "../lib/format";
import { Eyebrow, Pill, Section, StatusBadge } from "./ui";

const checks = [
  "Procesare locală, pe cutia de lângă cameră",
  "0 video salvate pe disk sau în cloud",
  "0 imagini trimise către un model",
  "0 recunoaștere facială",
  "0 date biometrice",
  "În aplicație ajunge doar pachetul de mai jos",
];

export function LittleLaw() {
  const [rawL, setRawL] = useState(49);
  const [rawCal, setRawCal] = useState(1);
  const [rawLambda, setRawLambda] = useState(25);
  const [presetId, setPresetId] = useState("intrare");
  const [copied, setCopied] = useState(false);

  const L = Math.round(rawL);
  const calibration = roundTo(rawCal, 2);
  const lambda = roundTo(rawLambda, 1);
  const lCal = roundTo(L * calibration, 2);
  const wait = lambda > 0 ? roundTo(lCal / lambda, 2) : 0;
  const status = waitStatus(wait);

  const packet = useMemo(
    () => ({
      schema: "slownib.edge.v1",
      camera: {
        id: "cctv-plaza-04",
        mount_m: "3-4",
        detector: "yolo11x_tiled_roi",
        confidence: 0.15,
      },
      queue: {
        L_raw: L,
        calibration_factor: calibration,
        L: lCal,
        lambda_per_min: lambda,
        lambda_source: "pos",
        W_minutes: wait,
        status,
        thresholds_min: { galben_de_la: 5, rosu_de_la: 10 },
      },
      privacy: {
        hackstage_art: "9.5",
        video_stored: false,
        images_sent: false,
        facial_recognition: false,
        biometrics: false,
        payload: "json_counts_only",
      },
    }),
    [L, calibration, lCal, lambda, wait, status],
  );

  const json = JSON.stringify(packet, null, 2);

  function applyPreset(id: string) {
    const preset = lambdaPresets.find((item) => item.id === id);
    if (!preset) return;
    setPresetId(id);
    setRawL(preset.L);
    setRawLambda(preset.lambda);
    setRawCal(1);
  }

  async function copyJson() {
    try {
      await navigator.clipboard.writeText(json);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Section id="little">
      <Eyebrow>Legea lui Little</Eyebrow>
      <h2 className="mt-3 max-w-3xl font-display text-3xl font-extrabold tracking-tight md:text-4xl">
        W = L / λ, apoi un JSON scurt
      </h2>
      <p className="mt-4 max-w-3xl text-white/75">
        L este numărul din poligon. λ vine din POS sau din scanere, nu din poză. Factorul de calibrare acoperă
        subestimarea sistematică a detectorului, între 1,00× și 1,20×. La nivelul ochilor, pe capturile Hackstage,
        factorii au fost 2,6× și 2,9×, pentru că ocluzia e altfel: acei factori nu sunt validați și nu intră pe
        acest glisor.
      </p>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
        <div className="rounded-[24px] border border-[#242424] bg-[#111] p-5">
          <div className="flex flex-wrap gap-2">
            {lambdaPresets.map((preset) => (
              <Pill key={preset.id} active={preset.id === presetId} onClick={() => applyPreset(preset.id)}>
                {preset.label}
              </Pill>
            ))}
          </div>
          <p className="mt-3 text-sm text-white/55">
            {lambdaPresets.find((preset) => preset.id === presetId)?.note}
          </p>

          <div className="mt-6 space-y-5">
            <Slider
              label="L · persoane detectate în ROI"
              min={0}
              max={80}
              step={1}
              value={L}
              display={String(L)}
              onChange={(value) => {
                setRawL(value);
                setPresetId("");
              }}
            />
            <Slider
              label="Factor de calibrare"
              min={1}
              max={1.2}
              step={0.01}
              value={calibration}
              display={`${roFixed(calibration, 2)}×`}
              onChange={(value) => {
                setRawCal(value);
                setPresetId("");
              }}
            />
            <Slider
              label="λ · persoane servite pe minut"
              min={0.5}
              max={30}
              step={0.1}
              value={lambda}
              display={`${roFixed(lambda, 1)}/min`}
              onChange={(value) => {
                setRawLambda(value);
                setPresetId("");
              }}
            />
          </div>

          <div className="mt-6 rounded-[24px] border border-[#242424] bg-[#0a0a0a] p-5">
            <p className="font-mono text-sm text-[#c1a5fc]">
              W = {L} × {roFixed(calibration, 2)} / {roFixed(lambda, 1)} = {roFixed(wait, 2)} min
            </p>
            <p className="mt-3 font-display text-5xl font-extrabold" style={{ color: statusColor[status] }}>
              {roFixed(wait, 2)} <span className="text-2xl text-white">min</span>
            </p>
            <div className="mt-3">
              <StatusBadge status={status} />
            </div>
          </div>
        </div>

        <div id="gdpr" className="section-anchor space-y-4">
          <div className="rounded-[24px] border border-[#242424] bg-[#0a0a0a] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <Eyebrow>GDPR Edge</Eyebrow>
                <h3 className="mt-2 font-display text-2xl font-extrabold">Pachetul care pleacă</h3>
              </div>
              <button
                type="button"
                className="focus-ring rounded-full bg-[#ffa0d1] px-4 py-2 text-sm font-semibold text-black"
                onClick={copyJson}
              >
                {copied ? "Copiat" : "Copiază JSON"}
              </button>
            </div>
            <pre className="mt-4 overflow-x-auto rounded-[20px] border border-[#242424] bg-black p-4 font-mono text-[12px] leading-relaxed text-[#bce7ff]">
              {json}
            </pre>
            <p className="mt-3 text-xs text-white/45">
              Previzualizare. JSON-ul folosește punctul zecimal. Pragurile sunt cele din benchmark: verde sub 5
              minute, galben între 5 și 10, roșu de la 10 în sus.
            </p>
          </div>

          <ul className="rounded-[24px] border border-[#74ca3b]/40 bg-[#111] p-5">
            {checks.map((item) => (
              <li key={item} className="flex gap-3 py-1.5 text-sm text-white/85">
                <span className="font-mono text-[#74ca3b]" aria-hidden="true">
                  ✓
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Section>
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
      <span className="mb-2 flex items-center justify-between gap-3 text-sm">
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
        aria-valuetext={display}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}
