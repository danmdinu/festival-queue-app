import { useEffect, useRef, useState } from "react";
import { askNibi, NIBI_CHIPS, nibiTips, type NibiReply } from "../../lib/nibi";
import { useNow } from "../../lib/useNow";
import { useStore } from "../../state/store";

type ChatItem = { id: number; role: "user" | "nibi"; text: string; reply?: NibiReply };

function ReplyActions({ reply, onCamera }: { reply: NibiReply; onCamera: (standId: string) => void }) {
  const { state, toggleAction } = useStore();
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {reply.actions.map((action) => {
        if (action.kind === "plan") {
          const applied = state.appliedActionIds.includes(action.actionId);
          return (
            <button
              key={action.actionId}
              type="button"
              disabled={applied}
              className="focus-ring rounded-full bg-[#ffa0d1] px-3 py-1.5 text-xs font-semibold text-black disabled:opacity-60"
              onClick={() => toggleAction(action.actionId)}
            >
              {applied ? "În planul pentru mâine" : "Adaugă în planul pentru mâine"}
            </button>
          );
        }
        return (
          <button
            key={action.standId}
            type="button"
            className="focus-ring rounded-full border border-[#c1a5fc]/60 px-3 py-1.5 text-xs font-semibold text-[#c1a5fc]"
            onClick={() => onCamera(action.standId)}
          >
            Vezi cadre live
          </button>
        );
      })}
    </div>
  );
}

export function NibiAssistant() {
  const { state, toggleAction, openCamera } = useStore();
  const now = useNow(1000);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [cardDraft, setCardDraft] = useState("");
  const [tipId, setTipId] = useState<"now" | "wave" | "tomorrow" | "gates" | "util">("now");
  const [chat, setChat] = useState<ChatItem[]>([]);
  const listRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(1);
  const ctx = {
    stands: state.stands,
    showStartedAt: state.showStartedAt,
    now,
    appliedActionIds: state.appliedActionIds,
  };
  const tips = nibiTips(ctx);
  const tip = tips.find((item) => item.id === tipId) ?? tips[0];

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [chat, open]);

  function ask(question: string) {
    const text = question.trim();
    if (!text) return;
    const reply = askNibi(text, ctx);
    const userId = nextId.current++;
    const nibiId = nextId.current++;
    setChat((items) => [
      ...items,
      { id: userId, role: "user", text },
      { id: nibiId, role: "nibi", text: reply.title, reply },
    ]);
    setDraft("");
    setCardDraft("");
    setOpen(true);
  }

  return (
    <>
      {tip && (
        <aside id="nibi-acum" className="nibi-glow rounded-[24px] border border-[#ffa0d1]/50 bg-[#111] p-4 md:p-5">
          <div className="flex items-start gap-3 md:gap-4">
            <div
              className="grid size-14 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#ffa0d1] to-[#c1a5fc] font-display text-sm font-extrabold text-black"
              aria-hidden="true"
            >
              Nibi
            </div>
            <div className="min-w-0 flex-1 rounded-[24px] rounded-tl-md border border-[#c1a5fc]/40 bg-[#0a0a0a] px-4 py-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#ffa4d7]">Nibi spune:</p>
              <p className="mt-2 text-sm leading-relaxed text-white/90 md:text-base">{tip.speech}</p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2 pl-0 md:pl-[4.5rem]">
            {tips.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={item.id === tip.id}
                className={`focus-ring rounded-full px-3 py-1.5 text-xs font-semibold ${
                  item.id === tip.id ? "bg-[#ffa0d1] text-black" : "border border-[#c1a5fc]/50 text-[#c1a5fc]"
                }`}
                onClick={() => setTipId(item.id)}
              >
                {item.chip}
              </button>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2 md:pl-[4.5rem]">
            {tip.actions.map((action) =>
              action.kind === "plan" ? (
                <button
                  key={action.actionId}
                  type="button"
                  disabled={state.appliedActionIds.includes(action.actionId)}
                  className="focus-ring rounded-full bg-[#ffa0d1] px-4 py-2 text-sm font-semibold text-black disabled:opacity-60"
                  onClick={() => toggleAction(action.actionId)}
                >
                  {state.appliedActionIds.includes(action.actionId) ? "În planul pentru mâine" : "Adaugă în planul pentru mâine"}
                </button>
              ) : (
                <button
                  key={action.standId}
                  type="button"
                  className="focus-ring rounded-full border border-[#c1a5fc]/60 px-4 py-2 text-sm font-semibold text-[#c1a5fc]"
                  onClick={() => openCamera(action.standId)}
                >
                  Vezi cadre live
                </button>
              ),
            )}
          </div>
          <form
            className="mt-3 flex gap-2 md:pl-[4.5rem]"
            onSubmit={(event) => {
              event.preventDefault();
              ask(cardDraft);
            }}
          >
            <input
              value={cardDraft}
              onChange={(event) => setCardDraft(event.target.value)}
              placeholder="Întreabă-l pe Nibi"
              aria-label="Întreabă-l pe Nibi"
              className="focus-ring min-w-0 flex-1 rounded-full border border-[#242424] bg-[#0a0a0a] px-4 py-2.5 text-sm outline-none"
            />
            <button type="submit" className="focus-ring shrink-0 rounded-full border border-[#ffa0d1]/70 px-4 py-2 text-sm font-semibold text-[#ffa4d7]">
              Întreabă-l pe Nibi
            </button>
          </form>
        </aside>
      )}

      {!open && (
        <button
          type="button"
          className="nibi-glow focus-ring fixed bottom-4 right-4 z-40 rounded-full bg-gradient-to-r from-[#ffa0d1] to-[#c1a5fc] px-4 py-3 text-sm font-semibold text-black"
          onClick={() => setOpen(true)}
        >
          Nibi · Asistent AI
        </button>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/55" onClick={() => setOpen(false)}>
          <aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="nibi-title"
            className="flex h-full w-full max-w-md flex-col border-l border-[#242424] bg-[#0a0a0a] shadow-[-16px_0_48px_rgba(193,165,252,0.16)]"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="flex items-start justify-between gap-3 border-b border-[#242424] px-4 py-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#c1a5fc]">NIBIRU</p>
                <h2 id="nibi-title" className="mt-1 font-display text-2xl font-extrabold uppercase tracking-wide">
                  Nibi · Asistent AI
                </h2>
                <p className="mt-1 text-xs text-white/50">Răspunsuri din datele live ale dashboard-ului. Fără API extern.</p>
              </div>
              <button
                type="button"
                className="focus-ring rounded-full border border-[#242424] px-3 py-1.5 text-xs font-semibold"
                onClick={() => setOpen(false)}
              >
                Închide
              </button>
            </header>

            <div ref={listRef} className="flex-1 space-y-3 overflow-auto px-4 py-4">
              {chat.length === 0 && (
                <p className="rounded-[20px] border border-[#242424] bg-[#111] px-3 py-3 text-sm leading-relaxed text-white/70">
                  Nibi spune: întreabă-mă despre banii pierduți, valul de la scenă sau planul de mâine. Îți răspund eu, din ce văd acum pe ecran.
                </p>
              )}
              {chat.map((item) =>
                item.role === "user" ? (
                  <p key={item.id} className="ml-8 rounded-[20px] bg-[#ffa0d1] px-3 py-2 text-sm font-medium text-black">
                    {item.text}
                  </p>
                ) : (
                  <div key={item.id} className="mr-4 rounded-[20px] border border-[#c1a5fc]/30 bg-[#111] px-3 py-3 text-sm">
                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#ffa4d7]">Nibi spune:</p>
                    {item.reply?.body && <p className="mt-2 leading-relaxed text-white/90">{item.reply.body}</p>}
                    {item.reply && item.reply.bullets.length > 0 && (
                      <ul className="mt-2 grid gap-1 text-xs leading-relaxed text-white/60">
                        {item.reply.bullets.map((line) => (
                          <li key={line}>{line}</li>
                        ))}
                      </ul>
                    )}
                    {item.reply && (
                      <ReplyActions
                        reply={item.reply}
                        onCamera={(standId) => {
                          openCamera(standId);
                          setOpen(false);
                        }}
                      />
                    )}
                  </div>
                ),
              )}
            </div>

            <div className="border-t border-[#242424] px-4 py-3">
              <div className="mb-3 flex flex-wrap gap-2">
                {NIBI_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    className="focus-ring rounded-full border border-[#242424] px-3 py-1.5 text-left text-[11px] font-semibold text-white/80"
                    onClick={() => ask(chip)}
                  >
                    {chip}
                  </button>
                ))}
              </div>
              <form
                className="flex gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  ask(draft);
                }}
              >
                <input
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder="Întreabă-l pe Nibi…"
                  aria-label="Întrebare pentru Nibi"
                  className="focus-ring min-w-0 flex-1 rounded-full border border-[#242424] bg-[#111] px-4 py-2.5 text-sm outline-none"
                />
                <button type="submit" className="focus-ring rounded-full bg-[#ffa0d1] px-4 py-2 text-sm font-semibold text-black">
                  Trimite
                </button>
              </form>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
