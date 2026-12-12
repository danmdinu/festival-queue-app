import { useState } from "react";
import {
  flowLabel,
  formatNum,
  formatRon,
  isSeller,
  rollupProducts,
  standRevenue15,
  standRevenueToday,
} from "../../lib/metrics";
import type { Stand } from "../../types";

export function SalesBoard({ stands }: { stands: Stand[] }) {
  const sellers = stands.filter(isSeller);
  const [mode, setMode] = useState<"locatie" | "produse">("locatie");
  const [standId, setStandId] = useState(sellers[0]?.id ?? "");
  const [productName, setProductName] = useState("");
  const products = rollupProducts(sellers);
  const selected = sellers.find((stand) => stand.id === standId) ?? sellers[0];
  const focus = products.find((product) => product.name === productName) ?? products[0];

  return (
    <section id="vanzari" className="rounded-[24px] border border-[#242424] bg-[#111] p-4 md:p-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#ddbb63]">Încasări simulate</p>
          <h2 className="mt-1 font-display text-xl font-extrabold uppercase tracking-wide">Vânzări (scenariu simulat)</h2>
        </div>
        <div className="flex rounded-full border border-[#242424] bg-[#0a0a0a] p-0.5 text-sm font-semibold">
          <button
            type="button"
            className={`focus-ring rounded-full px-3 py-1.5 ${mode === "locatie" ? "bg-[#ffa0d1] text-black" : "text-white/70"}`}
            aria-pressed={mode === "locatie"}
            onClick={() => setMode("locatie")}
          >
            Pe locație
          </button>
          <button
            type="button"
            className={`focus-ring rounded-full px-3 py-1.5 ${mode === "produse" ? "bg-[#ffa0d1] text-black" : "text-white/70"}`}
            aria-pressed={mode === "produse"}
            onClick={() => setMode("produse")}
          >
            Pe produse
          </button>
        </div>
      </div>

      {mode === "locatie" ? (
        <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <ul className="grid gap-2">
            {sellers
              .slice()
              .sort((a, b) => standRevenue15(b) - standRevenue15(a))
              .map((stand) => {
                const active = stand.id === selected?.id;
                return (
                  <li key={stand.id}>
                    <button
                      type="button"
                      className={`focus-ring w-full rounded-[20px] border px-3 py-3 text-left ${
                        active ? "border-[#ffa0d1] bg-[#ffa0d1]/10" : "border-[#242424] bg-[#0a0a0a]"
                      }`}
                      onClick={() => setStandId(stand.id)}
                    >
                      <span className="flex items-start justify-between gap-3">
                        <span>
                          <span className="block font-semibold">{stand.name}</span>
                          <span className="mt-1 block text-[11px] text-white/45">
                            {stand.live.ordersPlaced15} date · {stand.live.ordersPicked15} preluate
                          </span>
                        </span>
                        <span className="text-right">
                          <span className="block font-semibold tabular-nums">{formatRon(standRevenue15(stand))}</span>
                          <span className="mt-1 block text-[11px] text-white/40">ultimele 15 min</span>
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
          </ul>
          {selected && (
            <div className="rounded-[20px] border border-[#242424] bg-[#0a0a0a] p-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-white/40">{selected.zone}</p>
              <h3 className="mt-1 font-display text-2xl font-extrabold uppercase tracking-wide">{selected.name}</h3>
              <p className="mt-2 text-sm text-white/60">
                {flowLabel(selected.category)} · azi {formatRon(standRevenueToday(selected))}
              </p>
              <ul className="mt-4 grid gap-2">
                {selected.live.products.map((product) => (
                  <li key={product.id} className="flex items-center justify-between gap-3 rounded-2xl border border-[#242424] px-3 py-2">
                    <span>
                      <span className="block text-sm font-semibold">{product.name}</span>
                      <span className="text-[11px] text-white/45">
                        {formatNum(product.unitsSold, 0)} bucăți azi · {formatNum(product.units15, 0)} în 15 min
                      </span>
                    </span>
                    <span className="text-sm font-semibold tabular-nums">{formatRon(product.units15 * product.priceRon)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <ul className="grid gap-2">
            {products.map((product) => {
              const active = product.name === focus?.name;
              return (
                <li key={product.name}>
                  <button
                    type="button"
                    className={`focus-ring w-full rounded-[20px] border px-3 py-3 text-left ${
                      active ? "border-[#ffa0d1] bg-[#ffa0d1]/10" : "border-[#242424] bg-[#0a0a0a]"
                    }`}
                    onClick={() => setProductName(product.name)}
                  >
                    <span className="flex items-start justify-between gap-3">
                      <span>
                        <span className="block font-semibold">{product.name}</span>
                        <span className="mt-1 block text-[11px] text-white/45">
                          {formatNum(product.unitsSold, 0)} bucăți · {formatNum(product.units15 / 15, 1)}/min
                        </span>
                      </span>
                      <span className="font-semibold tabular-nums">{formatRon(product.revenue15)}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {focus && (
            <div className="rounded-[20px] border border-[#242424] bg-[#0a0a0a] p-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-white/40">Pe standuri</p>
              <h3 className="mt-1 font-display text-2xl font-extrabold uppercase tracking-wide">{focus.name}</h3>
              <p className="mt-2 text-sm text-white/60">Azi {formatRon(focus.revenueToday)} · ultimele 15 min {formatRon(focus.revenue15)}</p>
              <ul className="mt-4 grid gap-2">
                {focus.stands
                  .slice()
                  .sort((a, b) => b.units15 - a.units15)
                  .map((stand) => (
                    <li key={stand.id} className="flex items-center justify-between gap-3 rounded-2xl border border-[#242424] px-3 py-2 text-sm">
                      <span>{stand.name}</span>
                      <span className="tabular-nums text-white/70">
                        {formatNum(stand.unitsSold, 0)} azi · {formatNum(stand.units15, 0)} / 15 min
                      </span>
                    </li>
                  ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
