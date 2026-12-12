import {
  detailPane,
  displayedWait,
  isSeller,
  type DetailPane,
} from "../../lib/metrics";
import type { Stand } from "../../types";
import { OpsQueues } from "./OpsQueues";
import { SalesBoard } from "./SalesBoard";
import { StandCard } from "./StandCard";
import { WaitBreakdown } from "./WaitBreakdown";

const PANES: { id: DetailPane; label: string }[] = [
  { id: "intrari", label: "Intrări" },
  { id: "food", label: "Food" },
  { id: "bar", label: "Bar" },
  { id: "utilitati", label: "Utilități" },
];

export function DetailTab({
  stands,
  trail,
  pane,
  onPane,
  onOpenCamera,
}: {
  stands: Stand[];
  trail: Record<string, number[]>;
  pane: DetailPane;
  onPane: (pane: DetailPane) => void;
  onOpenCamera: (id: string) => void;
}) {
  const rows = stands.filter((stand) => detailPane(stand) === pane).sort((a, b) => displayedWait(b) - displayedWait(a));
  const commercial = pane === "food" || pane === "bar";
  const avg = rows.length ? rows.reduce((sum, stand) => sum + displayedWait(stand), 0) / rows.length : 0;
  const busiest = rows[0];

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

      <WaitBreakdown stands={rows} trail={trail} avgWait={avg} />

      {commercial ? (
        <>
          <SalesBoard stands={rows.filter(isSeller)} />
          <div className="grid gap-4 xl:grid-cols-2">
            {rows.map((stand) => (
              <StandCard key={stand.id} stand={stand} />
            ))}
          </div>
        </>
      ) : (
        <OpsQueues stands={rows} filter="toate" />
      )}

      <section className="flex flex-wrap items-center justify-between gap-3 rounded-[24px] border border-[#242424] bg-[#111] p-4">
        <div>
          <h2 className="font-display text-lg font-extrabold uppercase tracking-wide">Cadre live</h2>
          <p className="mt-1 max-w-xl text-sm text-white/55">
            Flux simulat pentru punctul din categoria asta: status, zonă ROI și numărul din coadă.
          </p>
        </div>
        {busiest && (
          <button
            type="button"
            className="focus-ring rounded-full bg-[#ffa0d1] px-4 py-2 text-sm font-semibold text-black"
            onClick={() => onOpenCamera(busiest.id)}
          >
            Cadre live
          </button>
        )}
      </section>
    </section>
  );
}
