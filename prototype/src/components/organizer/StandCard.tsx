import { useStore } from "../../state/store";
import {
  balking,
  CATEGORY_LABEL,
  computedWait,
  displayedWait,
  flowLabel,
  formatMin,
  formatNum,
  formatRon,
  isOverloaded,
  loadPct,
  posGap,
  serviceDiagnosis,
  STATUS_COLOR,
  STATUS_LABEL,
  statusOf,
} from "../../lib/metrics";
import type { Category, Stand } from "../../types";

function speedUnit(category: Category): string {
  if (category === "intrari") return "sec/trecere";
  if (category === "cashless") return "sec/tranzacție";
  return "sec/comandă";
}

export function StandCard({ stand }: { stand: Stand }) {
  const { openCamera } = useStore();
  const status = statusOf(stand);
  const wait = displayedWait(stand);
  const formula = computedWait(stand);
  const load = loadPct(stand);
  const gap = posGap(stand);
  const overloaded = isOverloaded(stand);
  const diagnosis = serviceDiagnosis(stand);
  const loss = balking(stand);
  const bar = load >= 90 ? "#ff6a6a" : load >= 70 ? "#ddbb63" : "#74ca3b";
  const tagColor =
    diagnosis.diagnosis === "slow" ? "border-[#ff6a6a]/50 text-[#ffb4b4]" : "border-[#ddbb63]/50 text-[#f3e2ae]";

  return (
    <article className="rounded-[24px] border border-[#242424] bg-[#111] p-4">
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
        >
          {STATUS_LABEL[status]}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-[0.12em] text-white/40">Coadă L</p>
          <p className="font-display text-3xl font-extrabold tabular-nums">{stand.live.queueCount}</p>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-[0.12em] text-white/40">Așteptare W</p>
          <p className="font-display text-3xl font-extrabold tabular-nums">{formatMin(wait)}</p>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-[0.12em] text-white/40">Servire</p>
          <p className="font-display text-3xl font-extrabold tabular-nums">{formatNum(diagnosis.seconds, 0)}</p>
          <p className="text-[10px] text-white/40">{speedUnit(stand.category)}</p>
        </div>
      </div>
      <p className="mt-1 text-[11px] text-white/40">
        W = L / λ = {formatMin(formula)} · λ {formatNum(stand.live.serviceRatePerMin, 2)}/min
      </p>

      {diagnosis.diagnosis !== "steady" && (
        <p className={`mt-3 rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] ${tagColor}`}>
          {diagnosis.label}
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
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#242424]">
          <div
            className="h-full rounded-full"
            style={{ width: `${Math.min(100, (wait / 20) * 100)}%`, background: STATUS_COLOR[status] }}
          />
        </div>
        <p className="mt-1 text-[11px] text-white/45">
          {stand.capacity.open} / {stand.capacity.max} {stand.capacity.unit} deschise · {stand.capacity.staff} oameni acum,{" "}
          {stand.capacity.recommended} la vârf
        </p>
      </div>

      {overloaded && (
        <p className="mt-3 rounded-2xl border border-[#ff6a6a]/40 bg-[#ff6a6a]/10 px-3 py-2 text-xs text-[#ffb4b4]">
          Supraîncărcat · coada crește peste ritmul de servire
        </p>
      )}
      {gap.alert && (
        <p className="mt-2 rounded-2xl border border-[#ddbb63]/40 bg-[#ddbb63]/10 px-3 py-2 text-xs text-[#f3e2ae]">
          Cameră {stand.live.cameraServed15} vs POS {stand.live.ordersPicked15} · diferență {formatNum(gap.ratio * 100, 0)}%
        </p>
      )}
      {loss.peoplePerHour >= 1 && (
        <p className="mt-2 rounded-2xl border border-[#ff6a6a]/30 bg-black/30 px-3 py-2 text-xs text-white/75">
          Abandon ≈ {formatNum(loss.peoplePerHour, 0)} oameni/oră
          {loss.lostRonPerHour > 0 ? ` · ${formatRon(loss.lostRonPerHour)}/oră pierdut` : ""}
        </p>
      )}

      <button
        type="button"
        className="focus-ring mt-3 rounded-full border border-[#242424] px-4 py-2 text-sm font-semibold"
        onClick={() => openCamera(stand.id)}
      >
        Cadre live
      </button>
    </article>
  );
}
