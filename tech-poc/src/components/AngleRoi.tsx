import { useState } from "react";
import { angleModes } from "../data/benchmarks";
import { CompareSlider } from "./CompareSlider";
import { Eyebrow, Pill, Section } from "./ui";

export function AngleRoi() {
  const [modeId, setModeId] = useState(angleModes[0].id);
  const [sceneId, setSceneId] = useState(angleModes[0].scenes[0].id);
  const mode = angleModes.find((item) => item.id === modeId) ?? angleModes[0];
  const scene = mode.scenes.find((item) => item.id === sceneId) ?? mode.scenes[0];

  function selectMode(id: string) {
    const next = angleModes.find((item) => item.id === id) ?? angleModes[0];
    setModeId(next.id);
    setSceneId(next.scenes[0].id);
  }

  return (
    <Section id="unghi">
      <Eyebrow>Unghi și puterea ROI</Eyebrow>
      <h2 className="mt-3 max-w-3xl font-display text-3xl font-extrabold tracking-tight md:text-4xl">
        CCTV la 3–4 metri, nu camera de la nivelul ochilor
      </h2>
      <p className="mt-4 max-w-3xl text-white/75">{mode.summary}</p>

      <div className="mt-6 flex flex-wrap gap-2">
        {angleModes.map((item) => (
          <Pill key={item.id} active={item.id === mode.id} onClick={() => selectMode(item.id)}>
            {item.label}
          </Pill>
        ))}
      </div>

      {mode.scenes.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {mode.scenes.map((item) => (
            <Pill key={item.id} active={item.id === scene.id} onClick={() => setSceneId(item.id)}>
              {item.label}
            </Pill>
          ))}
        </div>
      )}

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(280px,0.8fr)]">
        <CompareSlider
          rawSrc={`/scenes/${scene.file}.jpg`}
          detSrc={`/scenes/det_${scene.file}.jpg`}
          rawAlt={scene.altRaw}
          detAlt={scene.altDet}
          width={1280}
          height={720}
          blur={false}
        />
        <dl className="grid gap-3">
          {scene.facts.map((fact) => (
            <div key={fact.label} className="rounded-[24px] border border-[#242424] bg-[#111] px-4 py-3">
              <dt className="text-[12px] uppercase tracking-[0.12em] text-white/45">{fact.label}</dt>
              <dd className="mt-1 font-mono text-2xl text-white">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Section>
  );
}
