import { CameraThumb } from "./CameraFeeds";
import { useStore } from "../../state/store";
import {
  CATEGORY_LABEL,
  STATUS_COLOR,
  STATUS_LABEL,
  computedWait,
  displayedWait,
  flowLabel,
  formatMin,
  formatNum,
  isOverloaded,
  loadPct,
  posGap,
  promoEligible,
  statusOf,
} from "../../lib/metrics";
import type { Stand } from "../../types";

export function StandCard({ stand }: { stand: Stand }) {
  const { state, setDiscount, togglePromo } = useStore();
  const promo = state.promos[stand.id];
  const status = statusOf(stand);
  const wait = displayedWait(stand);
  const formula = computedWait(stand);
  const load = loadPct(stand);
  const gap = posGap(stand);
  const overloaded = isOverloaded(stand);
  const eligible = promoEligible(stand);
  const delta = state.deltas[stand.id];
  const bar = load >= 90 ? "#ff6a6a" : load >= 70 ? "#ddbb63" : "#74ca3b";
  const active = !!promo?.active;

  return (
    <article
      className={`rounded-[24px] border bg-[#111] p-4 ${active ? "border-[#ff93d9]" : "border-[#242424]"}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#ffa4d7]">
            {CATEGORY_LABEL[stand.category]} · {stand.zone}
          </p>
          <h3 className="mt-1 font-display text-xl font-extrabold uppercase tracking-wide">{stand.name}</h3>
          <p className="mt-1 text-sm text-white/55">{stand.blurb}</p>
        </div>
        <span
          className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-black"
          style={{ background: STATUS_COLOR[status] }}
          title={`status: ${status}`}
        >
          {STATUS_LABEL[status]}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-[0.12em] text-white/40">Coadă L</p>
          <p className="font-display text-3xl font-extrabold tabular-nums">{stand.live.queueCount}</p>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-[0.12em] text-white/40">Așteptare W</p>
          <p className="font-display text-3xl font-extrabold tabular-nums">{formatMin(wait)}</p>
        </div>
      </div>
      <p className="mt-1 text-[11px] text-white/40">
        W = L / λ = {formatMin(formula)} · λ {formatNum(stand.live.serviceRatePerMin, 2)}/min
        {stand.live.camera.reportedWait != null && Math.abs(wait - formula) > 0.15
          ? " · W afișat din payload"
          : ""}
      </p>

      {state.redistribute && delta && (delta.queue !== 0 || delta.orders !== 0) && (
        <p className="mt-2 text-xs">
          {delta.queue !== 0 && (
            <span className={delta.queue < 0 ? "text-[#74ca3b]" : "text-[#ddbb63]"}>
              {delta.queue > 0 ? "+" : ""}
              {delta.queue} coadă
            </span>
          )}
          {delta.orders !== 0 && (
            <span className="ml-2 text-[#ffa4d7]">
              {delta.orders > 0 ? "+" : ""}
              {delta.orders} comenzi
            </span>
          )}
        </p>
      )}

      <div className="mt-4 border-t border-[#242424] pt-3">
        <div className="flex items-end justify-between gap-2">
          <p className="text-[11px] uppercase tracking-[0.12em] text-white/45">{flowLabel(stand.category)}</p>
          <p className="text-sm tabular-nums">
            <span className="font-semibold">{stand.live.ordersPlaced15}</span>
            <span className="text-white/40"> date · </span>
            <span className="font-semibold">{stand.live.ordersPicked15}</span>
            <span className="text-white/40"> preluate</span>
          </p>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#242424]">
          <div className="h-full rounded-full" style={{ width: `${Math.min(load, 100)}%`, background: bar }} />
        </div>
        <p className="mt-1 text-[11px] text-white/45">Încărcare {load}% din capacitatea pe 15 min</p>
      </div>

      {overloaded && (
        <p className="mt-3 rounded-2xl border border-[#ff6a6a]/40 bg-[#ff6a6a]/10 px-3 py-2 text-xs text-[#ffb4b4]">
          Supraîncărcat · coada crește peste ritmul de servire
        </p>
      )}
      {gap.alert && (
        <p className="mt-2 rounded-2xl border border-[#ddbb63]/40 bg-[#ddbb63]/10 px-3 py-2 text-xs text-[#f3e2ae]">
          Flux servit {stand.live.cameraServed15} vs POS {stand.live.ordersPicked15} · diferență{" "}
          {formatNum(gap.ratio * 100, 0)}% · risc de scurgere de venit
        </p>
      )}

      {state.telemetrySource === "poc" && (
        <p className="mt-3 font-mono text-[11px] leading-relaxed text-white/45">
          {stand.live.camera.cameraId} · {stand.live.camera.cameraAngle} · raw {stand.live.camera.rawDetectorCount} ×{" "}
          {formatNum(stand.live.camera.calibrationFactor, 2)} · {stand.live.camera.detector}
          {stand.live.camera.confidenceNote ? ` · ${stand.live.camera.confidenceNote}` : ""}
        </p>
      )}

      {(eligible || active) && promo && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-full border border-[#ff93d9] p-1">
            <button
              type="button"
              className="focus-ring grid size-8 place-items-center rounded-full text-lg text-[#ffa4d7] disabled:opacity-30"
              aria-label="Scade discountul"
              disabled={promo.discount <= 5}
              onClick={() => setDiscount(stand.id, promo.discount - 5)}
            >
              −
            </button>
            <span className="min-w-12 text-center text-sm font-semibold tabular-nums">−{promo.discount}%</span>
            <button
              type="button"
              className="focus-ring grid size-8 place-items-center rounded-full text-lg text-[#ffa4d7] disabled:opacity-30"
              aria-label="Crește discountul"
              disabled={promo.discount >= 30}
              onClick={() => setDiscount(stand.id, promo.discount + 5)}
            >
              +
            </button>
          </div>
          <button
            type="button"
            className={`focus-ring rounded-full px-4 py-2 text-sm font-semibold ${
              active ? "border border-[#ff93d9] text-[#ffa4d7]" : "bg-[#ffa0d1] text-black"
            }`}
            onClick={() => togglePromo(stand.id)}
          >
            {active ? "Oprește promoția" : `Activează discount −${promo.discount}%`}
          </button>
          {active && <span className="text-xs text-[#ffa4d7]">Vizibilă în aplicație</span>}
        </div>
      )}

      {stand.cameraPreview && <CameraThumb kind={stand.cameraPreview} />}
    </article>
  );
}
