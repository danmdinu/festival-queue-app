import { referenceSet, scenes, stabilityRuns } from "../data/benchmarks";
import { roFixed, roInt, usdFromTicks } from "../lib/format";
import { Eyebrow, Section } from "./ui";

export function Scorecard() {
  const runs = scenes.flatMap((scene) => scene.vlm);
  const tickSum = runs.reduce((sum, run) => sum + run.ticks, 0);
  const meanUsd = tickSum / runs.length / 10_000_000_000;
  const per100k = meanUsd * 100_000;
  const minTicks = Math.min(...runs.map((run) => run.ticks));
  const maxTicks = Math.max(...runs.map((run) => run.ticks));
  const nibiruLatency = scenes.filter((scene) => scene.group === "nibiru").map((scene) => scene.edge.latencyS);
  const nibiruMin = Math.min(...nibiruLatency);
  const nibiruMax = Math.max(...nibiruLatency);

  return (
    <Section id="yolo-vs-vlm">
      <Eyebrow>Tablou de scor</Eyebrow>
      <h2 className="mt-3 max-w-3xl font-display text-3xl font-extrabold tracking-tight md:text-4xl">
        De ce Object Detection Edge bate VLM Cloud
      </h2>
      <p className="mt-4 max-w-3xl text-base leading-relaxed text-white/75">
        Pe cele 5 imagini cu numărare manuală sigură, YOLO11x pe felii, cu ROI și prag 0,15, are eroare medie
        absolută {roFixed(referenceSet.yoloMae, 1)}% și un bias de {roFixed(referenceSet.yoloBias, 1)}%. grok-4.3 are{" "}
        {roFixed(referenceSet.vlmMae, 1)}% și bias {roFixed(referenceSet.vlmBias, 1)}%: pe precizia brută a acelui
        set, modelul vizual a ieșit puțin mai bine. Diferența de la festival este alta. Detectorul dă același număr
        la fiecare rulare, iar subestimarea are mereu același semn, deci se corectează cu un factor per cameră. Pe
        cele 4 scene Nibiru de sus, eroarea stă în {referenceSet.nibiruError}.
      </p>

      <div className="mt-8 overflow-x-auto rounded-[24px] border border-[#242424]">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead className="bg-[#111] text-[12px] uppercase tracking-[0.12em] text-white/50">
            <tr>
              <th className="px-4 py-3 font-semibold">Criteriu</th>
              <th className="px-4 py-3 font-semibold text-[#ffa4d7]">SlowNib Edge</th>
              <th className="px-4 py-3 font-semibold">VLM general · grok-4.3</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#242424] bg-[#0a0a0a]">
            <Row
              label="Precizie și stabilitate"
              edge={`MAE ${roFixed(referenceSet.yoloMae, 1)}% pe 5 imagini. Bias ${roFixed(referenceSet.yoloBias, 1)}%. Același număr la fiecare rulare.`}
              vlm={`MAE ${roFixed(referenceSet.vlmMae, 1)}%. Bias +${roFixed(referenceSet.vlmBias, 1)}%. Pe hackstage_entry_queue: ~18–22, apoi ~55–65.`}
            />
            <Row
              label="Latență"
              edge={`~${roFixed(referenceSet.yoloCpuS, 1)} s CPU pe setul de referință. ${roFixed(nibiruMin, 2)}–${roFixed(nibiruMax, 2)} s pe scenele Nibiru.`}
              vlm={`7,94–11,97 s în comparația din 12 decembrie. ~${referenceSet.vlmApiS} s în runda de referință.`}
            />
            <Row
              label="Cost per 100.000 cadre"
              edge="0 €. Inferența stă offline, fără API."
              vlm={`${roFixed(per100k, 2)} USD dacă fiecare cadru ar costa media celor ${runs.length} apeluri. Interval: ${roFixed(usdFromTicks(minTicks) * 100_000, 2)}–${roFixed(usdFromTicks(maxTicks) * 100_000, 2)} USD.`}
            />
            <Row
              label="Funcționare offline"
              edge="Da. Rulează pe cutia de lângă cameră."
              vlm="Nu. Cere rețea și trimite imaginea la API."
            />
            <Row
              label="GDPR din construcție"
              edge="0 imagini salvate sau trimise. Pleacă doar JSON-ul cu numărul."
              vlm="Imaginea pleacă în cloud ca să poată fi citită."
            />
          </tbody>
        </table>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <BarChart
          title="Eroare medie absolută"
          caption="Setul de 5 imagini sigure. Bară mai lungă înseamnă eroare mai mare."
          edge={referenceSet.yoloMae}
          vlm={referenceSet.vlmMae}
          max={20}
          edgeText={`${roFixed(referenceSet.yoloMae, 1)}%`}
          vlmText={`${roFixed(referenceSet.vlmMae, 1)}%`}
        />
        <BarChart
          title="Latență pe scenele Nibiru"
          caption="Secunde pe CPU, față de cele două rulări VLM de pe aceleași cadre."
          edge={nibiruMax}
          vlm={11.97}
          max={14}
          edgeText={`${roFixed(nibiruMin, 2)}–${roFixed(nibiruMax, 2)} s`}
          vlmText="7,94–11,97 s"
        />
        <BarChart
          title="Cost la 100.000 de cadre"
          caption="USD facturați. 1 USD = 10^10 ticks, cum raportează API-ul."
          edge={0}
          vlm={per100k}
          max={per100k}
          edgeText="0 €"
          vlmText={`${roFixed(per100k, 2)} USD`}
        />
      </div>

      <div className="mt-6 rounded-[24px] border border-[#ff93d9]/50 bg-[#111] p-5">
        <p className="font-display text-[13px] font-bold uppercase tracking-[0.12em] text-[#ffa0d1]">
          Ce se poate calibra
        </p>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-white/80">
          Bias-ul detectorului pe setul de 5 este {roFixed(referenceSet.yoloBias, 1)}%: pierde oameni parțial
          ascunși, mereu în aceeași direcție. Un factor per cameră, măsurat în prima oră, ridică numărul. Pe
          scenele Nibiru factorul măsurat este 1,00×; pe un CCTV real se folosește circa 1,15×. VLM-ul greșește în
          ambele sensuri și nu stă pe loc între rulări, deci nu se calibreză la fel. YOLO11n pe felii + ROI, varianta
          mai ușoară pentru edge, are MAE {roFixed(referenceSet.yolo11nMae, 1)}% și circa {roFixed(referenceSet.yolo11nCpuS, 1)}{" "}
          s pe CPU. Imaginile f, front_a și front_d nu intră în MAE, pentru că nu au un adevăr de referință
          numărabil.
        </p>
        <p className="mt-3 text-sm text-white/55">
          Pe 7 imagini, MAE urcă la {roFixed(referenceSet.yoloMae7, 1)}% pentru detector și {roFixed(referenceSet.vlmMae7, 1)}%
          pentru VLM. Costul mediu măsurat aici este {roFixed(meanUsd, 5)} USD/apel ({roInt(minTicks)}–
          {roInt(maxTicks)} ticks).
        </p>
      </div>

      <details className="mt-4 rounded-[24px] border border-[#242424] bg-[#0a0a0a] px-5 py-4">
        <summary className="cursor-pointer font-semibold">
          Stabilitatea VLM la temperatură 0, patru rulări pe același cadru
        </summary>
        <p className="mt-3 text-sm text-white/60">
          Alt experiment decât cele două rulări de mai sus. Detectorul, în aceleași condiții, nu se mișcă.
        </p>
        <ul className="mt-3 space-y-2 font-mono text-sm text-white/85">
          {stabilityRuns.map((row) => (
            <li key={row.image}>
              {row.image}: {row.runs} · manual {row.manual}
            </li>
          ))}
        </ul>
      </details>
    </Section>
  );
}

function Row({ label, edge, vlm }: { label: string; edge: string; vlm: string }) {
  return (
    <tr className="align-top">
      <th className="px-4 py-4 font-semibold text-white">{label}</th>
      <td className="px-4 py-4 text-white/85">{edge}</td>
      <td className="px-4 py-4 text-white/70">{vlm}</td>
    </tr>
  );
}

function BarChart({
  title,
  caption,
  edge,
  vlm,
  max,
  edgeText,
  vlmText,
}: {
  title: string;
  caption: string;
  edge: number;
  vlm: number;
  max: number;
  edgeText: string;
  vlmText: string;
}) {
  const safeMax = max <= 0 ? 1 : max;
  return (
    <figure className="rounded-[24px] border border-[#242424] bg-[#111] p-4">
      <figcaption>
        <p className="font-display font-bold text-white">{title}</p>
        <p className="mt-1 text-xs leading-relaxed text-white/50">{caption}</p>
      </figcaption>
      <div className="mt-4 space-y-3">
        <Meter name="Edge" value={edge} max={safeMax} text={edgeText} color="#74ca3b" />
        <Meter name="VLM" value={vlm} max={safeMax} text={vlmText} color="#ff6a6a" />
      </div>
    </figure>
  );
}

function Meter({
  name,
  value,
  max,
  text,
  color,
}: {
  name: string;
  value: number;
  max: number;
  text: string;
  color: string;
}) {
  const width = Math.max(value <= 0 ? 0 : 4, Math.min(100, (value / max) * 100));
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs text-white/70">
        <span>{name}</span>
        <span className="font-mono text-white">{text}</span>
      </div>
      <div className="h-2 rounded-full bg-[#242424]">
        <div className="h-2 rounded-full" style={{ width: `${width}%`, background: color }} />
      </div>
    </div>
  );
}
