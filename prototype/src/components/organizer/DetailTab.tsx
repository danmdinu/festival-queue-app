import {
  balking,
  detailPane,
  displayedWait,
  formatMin,
  formatNum,
  formatRon,
  serviceDiagnosis,
  standRevenue,
  STATUS_COLOR,
  statusOf,
  type DetailPane,
} from "../../lib/metrics";
import { opsAction } from "../../lib/metrics";
import type { Stand } from "../../types";

const PANES: { id: DetailPane; label: string }[] = [
  { id: "intrari", label: "Intrări" },
  { id: "food", label: "Food" },
  { id: "bar", label: "Bar" },
  { id: "utilitati", label: "Utilități" },
];

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-[0.12em] text-white/40">{label}</p>
      <p className="mt-1 text-sm font-semibold tabular-nums">{value}</p>
    </div>
  );
}

export function DetailTab({
  stands,
  pane,
  onPane,
}: {
  stands: Stand[];
  pane: DetailPane;
  onPane: (pane: DetailPane) => void;
}) {
  const rows = stands.filter((stand) => detailPane(stand) === pane).sort((a, b) => displayedWait(b) - displayedWait(a));
  const commercial = pane === "food" || pane === "bar";

  return (
    <section className="grid gap-4">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Categorii">
        {PANES.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={pane === item.id}
            className={`focus-ring rounded-full px-3 py-1.5 text-sm font-semibold ${
              pane === item.id ? "bg-[#ffa0d1] text-black" : "border border-[#242424] text-white/75"
            }`}
            onClick={() => onPane(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="grid gap-3">
        {rows.map((stand) => {
          const loss = balking(stand);
          const speed = serviceDiagnosis(stand);
          const online = stand.live.camera.online !== false;
          return (
            <article key={stand.id} className="rounded-[24px] border border-[#242424] bg-[#111] p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-extrabold uppercase tracking-wide">{stand.name}</h3>
                  <p className="text-xs text-white/45">{stand.zone}</p>
                </div>
                <span className="rounded-full px-2.5 py-1 text-[11px] font-bold uppercase text-black" style={{ background: STATUS_COLOR[statusOf(stand)] }}>
                  {formatMin(displayedWait(stand))}
                </span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Stat label="Oameni" value={formatNum(stand.live.queueCount, 0)} />
                <Stat label="Ritm" value={`${formatNum(stand.live.serviceRatePerMin, 1)} pers/min`} />
                <Stat label="Deschise" value={`${stand.capacity.open} / ${stand.capacity.max} ${stand.capacity.unit}`} />
                <Stat label="Staff" value={`${stand.capacity.staff} / ${stand.capacity.recommended} la vârf`} />
                {commercial && <Stat label="Vânzări live" value={formatRon(standRevenue(stand))} />}
                {commercial && <Stat label="Pierderi / oră" value={formatRon(loss.lostRonPerHour)} />}
                {commercial && <Stat label="Servire" value={`${formatNum(speed.seconds, 0)} sec/comandă`} />}
                <Stat label="Cameră" value={online ? "Activă" : "Offline"} />
              </div>
              {commercial && stand.live.products.length > 0 && (
                <ul className="mt-3 flex flex-wrap gap-2">
                  {stand.live.products.map((product) => (
                    <li key={product.id} className="rounded-full border border-[#242424] px-3 py-1 text-xs">
                      {product.name} · {formatNum(product.unitsSold, 0)} · {formatRon(product.unitsSold * product.priceRon)}
                    </li>
                  ))}
                </ul>
              )}
              {!commercial && <p className="mt-3 text-sm text-white/75">{opsAction(stand, stands)}</p>}
            </article>
          );
        })}
      </div>
    </section>
  );
}
