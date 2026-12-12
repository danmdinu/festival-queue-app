import { useState } from "react";
import { displayedWait, FAMILIES, FAMILY_LABEL, formatMin, rankLists, SUBCATEGORY_LABEL } from "../../lib/metrics";
import type { Family, Stand } from "../../types";

type Filter = Family | "toate";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "toate", label: "Toate" },
  ...FAMILIES.map((id) => ({ id, label: FAMILY_LABEL[id] })),
];

function heat(minutes: number): string {
  if (minutes >= 12) return "#ff6a6a";
  if (minutes >= 6) return "#ddbb63";
  return "#74ca3b";
}

function Column({
  title,
  hint,
  rows,
  scale,
  tone,
}: {
  title: string;
  hint: string;
  rows: Stand[];
  scale: number;
  tone: "busy" | "free";
}) {
  return (
    <article className="rounded-[24px] border border-[#242424] bg-[#111] p-4">
      <h3 className="font-display text-lg font-extrabold uppercase tracking-wide">{title}</h3>
      <p className="mt-1 text-xs text-white/50">{hint}</p>
      <ol className="mt-3 grid gap-2">
        {rows.map((stand, index) => {
          const wait = displayedWait(stand);
          const width = scale <= 0 ? 0 : Math.min(100, (wait / scale) * 100);
          return (
            <li key={stand.id} className="grid grid-cols-[1.4rem_minmax(0,1fr)_4.6rem] items-center gap-2">
              <span className="text-xs tabular-nums text-white/40">{index + 1}</span>
              <span className="min-w-0">
                <span className="flex items-baseline gap-2">
                  <span className="truncate text-sm font-semibold">{stand.name}</span>
                  <span className="shrink-0 text-[10px] uppercase tracking-[0.12em] text-[#c1a5fc]">
                    {FAMILY_LABEL[stand.family]}
                    {stand.subcategory === "toalete" ? ` · ${SUBCATEGORY_LABEL.toalete}` : ""}
                  </span>
                </span>
                <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-[#242424]">
                  <span
                    className="block h-full rounded-full"
                    style={{ width: `${width}%`, background: tone === "busy" ? heat(wait) : "#74ca3b" }}
                  />
                </span>
              </span>
              <span className="text-right text-sm font-semibold tabular-nums">{formatMin(wait)}</span>
            </li>
          );
        })}
      </ol>
    </article>
  );
}

export function RankColumns({ stands }: { stands: Stand[] }) {
  const [filter, setFilter] = useState<Filter>("toate");
  const { busy, free, total } = rankLists(stands, filter, 10);
  const scale = displayedWait(busy[0] ?? free[0]);

  return (
    <section className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Categorie pentru top 10">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={filter === item.id}
            className={`focus-ring rounded-full px-3 py-1.5 text-xs font-semibold ${
              filter === item.id ? "bg-[#ffa0d1] text-black" : "border border-[#242424] text-white/75"
            }`}
            onClick={() => setFilter(item.id)}
          >
            {item.label}
          </button>
        ))}
        <span className="text-xs text-white/40">{total} puncte · sortate după așteptarea de acum</span>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <Column
          title="Top 10 cozi"
          hint="Cele mai lungi așteptări, de sus în jos."
          rows={busy}
          scale={scale}
          tone="busy"
        />
        <Column
          title="Top 10 locații libere"
          hint="Cele mai scurte așteptări, de sus în jos."
          rows={free}
          scale={scale}
          tone="free"
        />
      </div>
    </section>
  );
}
