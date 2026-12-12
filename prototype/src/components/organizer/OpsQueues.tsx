import {
  displayedWait,
  formatMin,
  formatNum,
  isOperational,
  matchesQueueFilter,
  OPS_STATUS_LABEL,
  opsAction,
  opsAverages,
  STATUS_COLOR,
  statusOf,
  type QueueFamily,
} from "../../lib/metrics";
import type { Stand } from "../../types";

export function OpsSummary({ stands }: { stands: Stand[] }) {
  const avg = opsAverages(stands);
  const rows = [
    { label: "Intrări", value: avg.intrari },
    { label: "Toalete", value: avg.toalete },
    { label: "Top-up și utilități", value: avg.utilitati },
  ];

  return (
    <section aria-label="Rezumat cozi operaționale" className="grid gap-2 sm:grid-cols-3">
      {rows.map((row) => (
        <p key={row.label} className="rounded-full border border-[#242424] bg-[#111] px-4 py-2 text-sm">
          <span className="text-white/50">{row.label}</span>
          <span className="ml-2 font-semibold tabular-nums">{formatMin(row.value)}</span>
          <span className="ml-1 text-xs text-white/40">așteptare medie</span>
        </p>
      ))}
    </section>
  );
}

export function OpsQueues({ stands, filter }: { stands: Stand[]; filter: "toate" | QueueFamily }) {
  const rows = stands
    .filter((stand) => isOperational(stand) && matchesQueueFilter(stand, filter))
    .sort((a, b) => displayedWait(b) - displayedWait(a));
  if (rows.length === 0) return null;

  return (
    <section id="cozi-operationale">
      <div className="mb-3">
        <h2 className="font-display text-xl font-extrabold uppercase tracking-wide">
          Cozi operaționale · Intrări, Toalete & Utilități
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-white/55">
          Locurile fără vânzare, unde tot se formează coadă. Nu intră în venitul live.
        </p>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {rows.map((stand) => {
          const status = statusOf(stand);
          const online = stand.live.camera.online !== false;
          return (
            <article key={stand.id} className="rounded-[24px] border border-[#242424] bg-[#111] p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#c1a5fc]">{stand.zone}</p>
                  <h3 className="mt-1 font-display text-lg font-extrabold uppercase tracking-wide">{stand.name}</h3>
                </div>
                <span
                  className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-black"
                  style={{ background: STATUS_COLOR[status] }}
                >
                  {OPS_STATUS_LABEL[status]}
                </span>
              </div>
              <dl className="mt-3 grid grid-cols-3 gap-2 text-sm">
                <div>
                  <dt className="text-[11px] uppercase tracking-[0.12em] text-white/40">Așteptare</dt>
                  <dd className="font-display text-2xl font-extrabold tabular-nums">{formatMin(displayedWait(stand))}</dd>
                </div>
                <div>
                  <dt className="text-[11px] uppercase tracking-[0.12em] text-white/40">Coadă</dt>
                  <dd className="font-display text-2xl font-extrabold tabular-nums">{formatNum(stand.live.queueCount, 0)}</dd>
                </div>
                <div>
                  <dt className="text-[11px] uppercase tracking-[0.12em] text-white/40">Ritm</dt>
                  <dd className="font-display text-2xl font-extrabold tabular-nums">
                    {formatNum(stand.live.serviceRatePerMin, 1)}
                    <span className="text-sm text-white/45"> pers/min</span>
                  </dd>
                </div>
              </dl>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#242424]">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${Math.min(100, (displayedWait(stand) / 20) * 100)}%`, background: STATUS_COLOR[status] }}
                />
              </div>
              <p className="mt-2 text-xs text-white/70">
                {stand.capacity.open} / {stand.capacity.max} {stand.capacity.unit} deschise · {stand.capacity.staff} oameni acum,{" "}
                {stand.capacity.recommended} la vârf
              </p>
              <p className={`mt-2 text-xs font-semibold ${online ? "text-[#74ca3b]" : "text-[#ff6a6a]"}`}>
                {online ? "Cameră activă" : "Cameră offline"}
                <span className="font-normal text-white/40"> · {stand.live.camera.cameraId}</span>
              </p>
              <p className="mt-2 rounded-2xl border border-[#ffa0d1]/30 bg-[#ffa0d1]/10 px-3 py-2 text-sm text-white/85">
                {opsAction(stand, stands)}
              </p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
