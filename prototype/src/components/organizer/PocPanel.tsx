import { useState } from "react";
import { STAND_IDS } from "../../data/stands";
import { contractJson, parseCameraPayload } from "../../lib/telemetry";
import { useStore } from "../../state/store";
import { CameraFeeds } from "./CameraFeeds";

export function PocPanel() {
  const { state, applyPoc, setPocMessage, restoreSim } = useStore();
  const [endpoint, setEndpoint] = useState("/sample-telemetry.json");
  const [paste, setPaste] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const json = contractJson(state.stands, state.updatedAt);

  async function pull(url: string) {
    setBusy(true);
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data: unknown = await response.json();
      applyPoc(parseCameraPayload(data));
    } catch (error) {
      const detail = error instanceof Error ? error.message : "eroare necunoscută";
      setPocMessage(`Nu am putut prelua endpoint-ul. ${detail}. Poți lipi JSON-ul manual.`);
    } finally {
      setBusy(false);
    }
  }

  function applyPaste() {
    try {
      const text = paste.trim().replace(/^\uFEFF/, "");
      if (!text) throw new Error("Lipește un obiect sau o listă.");
      applyPoc(parseCameraPayload(JSON.parse(text) as unknown));
    } catch (error) {
      const detail = error instanceof Error ? error.message : "JSON invalid";
      setPocMessage(detail);
    }
  }

  async function copyContract() {
    try {
      await navigator.clipboard.writeText(json);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setPocMessage("Nu am putut copia. Selectează JSON-ul din panou.");
    }
  }

  return (
    <section id="conectare-poc" className="scroll-mt-24 rounded-[24px] border border-[#242424] bg-[#111] p-4 md:p-5">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[13px] font-bold uppercase tracking-[0.12em] text-[#ffa0d1]">Conectare POC Camere</p>
          <h2 className="mt-1 font-display text-2xl font-extrabold uppercase tracking-wide">Cadre live și contract JSON</h2>
        </div>
        <p className="max-w-md text-xs leading-relaxed text-white/50">
          Ambele cadre sunt cozi la Trenta Pizza, Hackstage: stânga și dreapta. Comută Original / YOLO + ROI ca să vezi bounding box-urile și poligonul galben.
        </p>
      </div>

      <CameraFeeds />

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/50">Contract telemetrie</p>
            <button type="button" className="focus-ring text-xs font-semibold text-[#ffa4d7]" onClick={() => void copyContract()}>
              {copied ? "Copiat" : "Copiază JSON"}
            </button>
          </div>
          <p className="mb-2 text-[11px] leading-relaxed text-white/45">
            stand_id, stand_name, camera_id, camera_angle, queue_count, raw_detector_count, calibration_factor,
            lambda_per_min, wait_minutes, status (green | yellow | red), confidence_note, detector, updated_at (ISO-8601).
            green → Liber, yellow → Moderat, red → Aglomerat. λ = lambda_per_min, L = queue_count.
          </p>
          <pre className="max-h-64 overflow-auto rounded-[20px] border border-[#242424] bg-[#0a0a0a] p-3 font-mono text-[11px] leading-relaxed text-[#d7d7d7]">
            {json}
          </pre>
        </div>

        <form
          className="flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            void pull(endpoint.trim() || "/sample-telemetry.json");
          }}
        >
          <label className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/50" htmlFor="poc-endpoint">
            Endpoint POC
          </label>
          <input
            id="poc-endpoint"
            value={endpoint}
            onChange={(event) => setEndpoint(event.target.value)}
            className="focus-ring rounded-full border border-[#242424] bg-[#0a0a0a] px-4 py-2.5 text-sm outline-none"
            spellCheck={false}
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={busy}
              className="focus-ring rounded-full bg-[#ffa0d1] px-4 py-2 text-sm font-semibold text-black disabled:opacity-50"
            >
              {busy ? "Preiau…" : "Preia JSON"}
            </button>
            <button
              type="button"
              className="focus-ring rounded-full border border-[#242424] px-4 py-2 text-sm"
              onClick={() => void pull("/sample-telemetry.json")}
              disabled={busy}
            >
              Exemplu demo
            </button>
            {state.telemetrySource === "poc" && (
              <button
                type="button"
                className="focus-ring rounded-full border border-[#242424] px-4 py-2 text-sm"
                onClick={restoreSim}
              >
                Revino la simulare
              </button>
            )}
          </div>
          <label className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/50" htmlFor="poc-paste">
            Sau lipește JSON
          </label>
          <textarea
            id="poc-paste"
            value={paste}
            onChange={(event) => setPaste(event.target.value)}
            placeholder='{"stand_id":"beach-bar","queue_count":2,"lambda_per_min":2.5,"wait_minutes":0.8,"status":"green","updated_at":"2026-12-12T10:45:00.000Z"}'
            className="focus-ring min-h-28 rounded-[20px] border border-[#242424] bg-[#0a0a0a] p-3 font-mono text-[12px] outline-none"
            spellCheck={false}
          />
          <button
            type="button"
            className="focus-ring self-start rounded-full border border-[#ff93d9] px-4 py-2 text-sm font-semibold text-[#ffa4d7]"
            onClick={applyPaste}
          >
            Aplică JSON
          </button>
          <p className="text-[11px] leading-relaxed text-white/40">
            Id-uri: {STAND_IDS.join(", ")}. Un obiect sau o listă. Potrivire după stand_id.
          </p>
          {state.pocMessage && (
            <p role="status" className="rounded-2xl border border-[#242424] bg-black/40 px-3 py-2 text-sm text-white/80">
              {state.pocMessage}
            </p>
          )}
        </form>
      </div>
    </section>
  );
}
