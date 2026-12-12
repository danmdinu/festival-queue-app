import { FAMILY_LABEL, formatMin, formatNum, securityProtocol, SUBCATEGORY_LABEL, type Severity } from "../../lib/metrics";
import { useStore } from "../../state/store";
import type { Stand } from "../../types";
import type { DashboardKpis } from "../../lib/metrics";

const SEVERITY_LABEL: Record<Severity, string> = {
  critic: "Critic",
  atentie: "Atenție",
  monitorizat: "Monitorizat",
};

const SEVERITY_COLOR: Record<Severity, string> = {
  critic: "#ff6a6a",
  atentie: "#ddbb63",
  monitorizat: "#c1a5fc",
};

export function SecurityTab({ kpi, stands }: { kpi: DashboardKpis; stands: Stand[] }) {
  const { openCamera } = useStore();
  const groups: Severity[] = ["critic", "atentie", "monitorizat"];

  return (
    <section className="grid gap-4">
      <div>
        <h2 className="font-display text-2xl font-extrabold uppercase tracking-wide">Alerte securitate</h2>
        <p className="mt-1 max-w-3xl text-sm text-white/60">
          Critic: așteptare ≥ 12 min sau ≥ 10 persoane / post deschis. Atenție: ≥ 6 min sau ≥ 6 persoane / post.
          Monitorizat: ≥ 3 min sau ≥ 3 persoane / post. Densitatea = oameni în coadă ÷ posturi deschise.
        </p>
        <p className="mt-2 text-sm text-white/80">
          {formatNum(kpi.alerts.active, 0)} active ({formatNum(kpi.alerts.critic, 0)} critice, {formatNum(kpi.alerts.atentie, 0)} atenție) ·{" "}
          {formatNum(kpi.alerts.monitorizat, 0)} monitorizate
        </p>
      </div>
      {groups.map((severity) => {
        const rows = kpi.alerts.rows.filter((row) => row.severity === severity);
        return (
          <section key={severity} className="grid gap-2">
            <h3 className="text-sm font-bold uppercase tracking-[0.14em]" style={{ color: SEVERITY_COLOR[severity] }}>
              {SEVERITY_LABEL[severity]} · {rows.length}
            </h3>
            {rows.length === 0 && <p className="text-sm text-white/45">Niciun punct în pragul ăsta.</p>}
            <ul className="grid gap-2">
              {rows.map((row) => (
                <li key={row.stand.id} className="rounded-[24px] border border-[#242424] bg-[#111] p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <span
                        className="rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-black"
                        style={{ background: SEVERITY_COLOR[severity] }}
                      >
                        {SEVERITY_LABEL[severity]}
                      </span>
                      <h4 className="mt-2 font-display text-lg font-extrabold uppercase tracking-wide">{row.stand.name}</h4>
                      <p className="mt-1 text-sm text-white/55">
                        {FAMILY_LABEL[row.stand.family]}
                        {row.stand.subcategory === "toalete" ? ` · ${SUBCATEGORY_LABEL.toalete}` : ""} · {row.stand.zone}
                      </p>
                    </div>
                    <dl className="grid grid-cols-2 gap-x-4 text-sm">
                      <div>
                        <dt className="text-[11px] uppercase tracking-[0.12em] text-white/40">Așteptare</dt>
                        <dd className="font-display text-2xl font-extrabold tabular-nums">{formatMin(row.wait)}</dd>
                      </div>
                      <div>
                        <dt className="text-[11px] uppercase tracking-[0.12em] text-white/40">Densitate</dt>
                        <dd className="font-display text-2xl font-extrabold tabular-nums">
                          {formatNum(row.density, 1)}
                          <span className="text-sm text-white/45"> / post</span>
                        </dd>
                      </div>
                    </dl>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm text-white/80">{securityProtocol(row.stand, stands)}</p>
                    <button
                      type="button"
                      className="focus-ring rounded-full bg-[#ffa0d1] px-3 py-1.5 text-xs font-semibold text-black"
                      onClick={() => openCamera(row.stand.id)}
                    >
                      Vezi cadre
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </section>
  );
}
