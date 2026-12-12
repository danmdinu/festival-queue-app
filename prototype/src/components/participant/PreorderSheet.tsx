import { useState } from "react";
import { IconClose } from "../icons";
import { formatRon } from "../../lib/metrics";
import type { Promo, Stand } from "../../types";

export function PreorderSheet({
  stand,
  promo,
  onClose,
  onClaim,
}: {
  stand: Stand;
  promo: Promo | undefined;
  onClose: () => void;
  onClaim: (claim: { standId: string; standName: string; discount: number; qty: number; totalRon: number }) => void;
}) {
  const [qty, setQty] = useState(1);
  const [done, setDone] = useState(false);
  const discount = promo?.active ? promo.discount : 0;
  const unit = Math.round(stand.priceRon * (1 - discount / 100) * 100) / 100;
  const subtotal = stand.priceRon * qty;
  const total = Math.round(unit * qty * 100) / 100;
  const code = `NIBI-${discount}-${stand.id.split("-")[0].toUpperCase()}`;

  function confirm() {
    if (done || stand.priceRon <= 0) return;
    setDone(true);
    onClaim({
      standId: stand.id,
      standName: stand.name,
      discount,
      qty,
      totalRon: total,
    });
  }

  return (
    <div className="absolute inset-0 z-30 flex items-end bg-black/70" role="presentation" onClick={onClose}>
      <div
        role="dialog"
        aria-labelledby="order-title"
        className="max-h-[88%] w-full overflow-y-auto rounded-t-[28px] border border-[#242424] bg-black px-4 pb-6 pt-4"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 id="order-title" className="mx-auto font-display text-xl font-extrabold uppercase tracking-wide">
            {stand.priceRon > 0 ? "Comanda ta" : stand.name}
          </h2>
          <button type="button" className="focus-ring grid size-9 place-items-center rounded-full border border-[#242424]" onClick={onClose} aria-label="Închide">
            <IconClose className="size-4" />
          </button>
        </div>

        {stand.priceRon <= 0 ? (
          <div className="rounded-[24px] border border-[#ff93d9] bg-[#111] p-4">
            <p className="text-sm text-white/70">{stand.blurb}</p>
            <p className="mt-3 text-sm">Intrarea nu are precomandă. Urmărește timpul de așteptare pe hartă.</p>
            <button type="button" className="focus-ring mt-4 w-full rounded-full bg-[#ffa0d1] py-3 text-sm font-bold text-black" onClick={onClose}>
              Am înțeles
            </button>
          </div>
        ) : done ? (
          <div className="rounded-[24px] border border-[#ff93d9] bg-[#111] p-5 text-center">
            <p className="font-display text-lg font-extrabold uppercase">Discount revendicat</p>
            <p className="mt-2 text-sm text-white/70">Arată codul la {stand.name}.</p>
            <p className="mt-4 font-display text-3xl font-extrabold tracking-widest text-[#ffa4d7]">{code}</p>
            <p className="mt-3 text-xs text-white/45">Flux demo · plata nu este procesată</p>
            <button type="button" className="focus-ring mt-4 w-full rounded-full bg-[#ffa0d1] py-3 text-sm font-bold text-black" onClick={onClose}>
              Gata
            </button>
          </div>
        ) : (
          <>
            <div className="rounded-[24px] border border-[#ff93d9] bg-[#0a0a0a] p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-[0.12em] text-white/45">{stand.zone}</p>
                  <p className="mt-1 font-semibold">{stand.item}</p>
                  <p className="text-sm text-[#ffa4d7]">{formatRon(stand.priceRon, 0)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="focus-ring grid size-9 place-items-center rounded-full border border-[#ff93d9] text-lg"
                    aria-label="Scade cantitatea"
                    onClick={() => setQty((value) => Math.max(1, value - 1))}
                  >
                    −
                  </button>
                  <span className="w-4 text-center tabular-nums">{qty}</span>
                  <button
                    type="button"
                    className="focus-ring grid size-9 place-items-center rounded-full border border-[#ff93d9] text-lg"
                    aria-label="Crește cantitatea"
                    onClick={() => setQty((value) => Math.min(6, value + 1))}
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between text-white/70">
                <dt>Subtotal</dt>
                <dd className="tabular-nums">{formatRon(subtotal, 2)}</dd>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-[#ffa4d7]">
                  <dt>Discount −{discount}%</dt>
                  <dd className="tabular-nums">−{formatRon(subtotal - total, 2)}</dd>
                </div>
              )}
              <div className="flex justify-between border-t border-[#242424] pt-2 font-semibold">
                <dt>Total</dt>
                <dd className="tabular-nums">{formatRon(total, 2)}</dd>
              </div>
            </dl>

            <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
              <label className="col-span-2">
                <span className="text-white/45">Email</span>
                <input readOnly value="andrei.mihai@demo.nibiru" className="mt-1 w-full rounded-2xl border border-[#242424] bg-[#111] px-3 py-2 text-sm" />
              </label>
              <label>
                <span className="text-white/45">Prenume</span>
                <input readOnly value="Andrei" className="mt-1 w-full rounded-2xl border border-[#242424] bg-[#111] px-3 py-2 text-sm" />
              </label>
              <label>
                <span className="text-white/45">Nume</span>
                <input readOnly value="Mihai" className="mt-1 w-full rounded-2xl border border-[#242424] bg-[#111] px-3 py-2 text-sm" />
              </label>
            </div>

            <button
              type="button"
              className="focus-ring mt-4 w-full rounded-full bg-[#ffa0d1] py-3.5 text-sm font-bold text-black"
              onClick={confirm}
            >
              {discount > 0 ? `Revendică ${formatRon(total, 2)} →` : `Plătește ${formatRon(total, 2)} →`}
            </button>
            <p className="mt-2 text-center text-[11px] text-white/40">Flux demo · plata nu este procesată</p>
          </>
        )}
      </div>
    </div>
  );
}
