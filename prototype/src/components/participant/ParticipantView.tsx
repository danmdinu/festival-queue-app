import { useEffect, useMemo, useState } from "react";
import { IconBell, IconCalendar, IconHome, IconMap, IconSearch, IconTicket, IconUser } from "../icons";
import { Logo } from "../Logo";
import {
  CATEGORY_LABEL,
  STATUS_COLOR,
  STATUS_LABEL,
  displayedWait,
  formatMin,
  norm,
  statusOf,
} from "../../lib/metrics";
import { useStore } from "../../state/store";
import type { Category, Stand } from "../../types";
import { BusynessMap } from "./BusynessMap";
import { PreorderSheet } from "./PreorderSheet";

type Tab = "acasa" | "bilete" | "harta" | "calendar" | "profil";
type Filter = "toate" | Category;

const TABS: { id: Tab; label: string; icon: typeof IconHome }[] = [
  { id: "acasa", label: "Acasă", icon: IconHome },
  { id: "bilete", label: "Bilete", icon: IconTicket },
  { id: "harta", label: "Hartă", icon: IconMap },
  { id: "calendar", label: "Calendar", icon: IconCalendar },
  { id: "profil", label: "Profil", icon: IconUser },
];

const FILTERS: { id: Filter; label: string }[] = [
  { id: "toate", label: "Toate" },
  { id: "mancare", label: "Mâncare" },
  { id: "baruri", label: "Baruri" },
  { id: "cashless", label: "Cashless" },
  { id: "intrari", label: "Intrări" },
];

export function ParticipantView() {
  const { state, addClaim } = useStore();
  const [tab, setTab] = useState<Tab>("harta");
  const [wide, setWide] = useState(false);
  const [filter, setFilter] = useState<Filter>("toate");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [sheetId, setSheetId] = useState<string | null>(null);
  const [notice, setNotice] = useState(false);
  const [clock, setClock] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setClock(new Date()), 30000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!sheetId) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSheetId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sheetId]);

  useEffect(() => {
    if (!selected) return;
    document.getElementById(`p-${selected}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [selected]);

  const visible = useMemo(() => {
    const q = norm(query.trim());
    return new Set(
      state.stands
        .filter((stand) => {
          if (filter !== "toate" && stand.category !== filter) return false;
          if (!q) return true;
          return norm(`${stand.name} ${stand.zone} ${stand.blurb} ${CATEGORY_LABEL[stand.category]}`).includes(q);
        })
        .map((stand) => stand.id),
    );
  }, [state.stands, filter, query]);

  const promos = state.stands.filter((stand) => state.promos[stand.id]?.active && visible.has(stand.id));
  const recommended = state.stands
    .filter((stand) => statusOf(stand) === "green" && visible.has(stand.id))
    .sort((a, b) => displayedWait(a) - displayedWait(b));
  const sheetStand = state.stands.find((stand) => stand.id === sheetId) ?? null;
  const time = clock.toLocaleTimeString("ro-RO", { hour: "2-digit", minute: "2-digit" });

  function openCart() {
    const promo = state.stands.find((stand) => state.promos[stand.id]?.active);
    if (promo) {
      setSheetId(promo.id);
      setTab("harta");
      return;
    }
    if (state.claims.length > 0) setTab("bilete");
  }

  const shell = (
    <div className={`relative flex min-h-0 flex-1 flex-col bg-black ${wide ? "min-h-[720px]" : "h-full"}`}>
      <div className="flex items-center justify-between px-5 pb-1 pt-3 text-[12px] font-medium">
        <span className="tabular-nums">{time}</span>
        <span className="text-white/70">NIBIRU</span>
        <span className="text-white/70">5G</span>
      </div>
      <div className="flex items-center gap-2 px-4 pb-3">
        <Logo className="size-8 shrink-0 text-white" />
        <label className="flex min-w-0 flex-1 items-center gap-2 rounded-full border border-[#242424] bg-[#111] px-3 py-2">
          <IconSearch className="size-4 shrink-0 text-white/50" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Caută stand, zonă"
            className="w-full bg-transparent text-sm outline-none placeholder:text-white/35"
            aria-label="Caută standuri"
          />
        </label>
        <button
          type="button"
          className="focus-ring relative grid size-9 shrink-0 place-items-center rounded-full border border-[#242424]"
          aria-label="Notificări"
          onClick={() => setNotice((open) => !open)}
        >
          <IconBell className="size-4" />
        </button>
        <button
          type="button"
          className="focus-ring relative grid size-9 shrink-0 place-items-center rounded-full border border-[#242424]"
          aria-label="Coș"
          onClick={openCart}
        >
          <IconTicket className="size-4" />
          {state.claims.length > 0 && (
            <span className="absolute -right-1 -top-1 grid size-4 place-items-center rounded-full bg-[#ffa0d1] text-[9px] font-bold text-black">
              {state.claims.length}
            </span>
          )}
        </button>
        <button
          type="button"
          className="focus-ring grid size-9 shrink-0 place-items-center rounded-full border border-[#242424]"
          aria-label="Profil"
          onClick={() => setTab("profil")}
        >
          <IconUser className="size-4" />
        </button>
      </div>
      {notice && (
        <div className="mx-4 mb-2 rounded-[20px] border border-[#242424] bg-[#111] p-3 text-sm">
          {promos.length === 0 ? "Nicio promoție live." : promos.map((stand) => (
            <button
              key={stand.id}
              type="button"
              className="block w-full py-1 text-left text-[#ffa4d7]"
              onClick={() => {
                setSheetId(stand.id);
                setNotice(false);
              }}
            >
              −{state.promos[stand.id]?.discount}% la {stand.name}
            </button>
          ))}
        </div>
      )}

      <div className="phone-scroll min-h-0 flex-1 overflow-y-auto px-4 pb-4">
        {tab === "harta" && (
          <MapTab
            wide={wide}
            stands={state.stands}
            visible={visible}
            promos={promos}
            promoState={state.promos}
            selected={selected}
            onSelect={setSelected}
            onOpen={setSheetId}
            filter={filter}
            setFilter={setFilter}
          />
        )}
        {tab === "acasa" && (
          <HomeTab
            promos={promos}
            promoState={state.promos}
            recommended={recommended}
            onOpen={setSheetId}
          />
        )}
        {tab === "bilete" && <TicketsTab claims={state.claims} />}
        {tab === "calendar" && <CalendarTab />}
        {tab === "profil" && <ProfileTab />}
      </div>

      <nav className="grid shrink-0 grid-cols-5 gap-1 border-t border-[#242424] bg-black/95 px-2 py-2">
        {TABS.map((item) => {
          const active = tab === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className={`focus-ring flex flex-col items-center gap-0.5 rounded-full px-1 py-1.5 text-[9px] font-bold uppercase tracking-[0.08em] ${
                active ? "bg-[#ffa0d1]/25 text-[#ffa0d1]" : "text-white/45"
              }`}
              onClick={() => setTab(item.id)}
            >
              <Icon className="size-4" />
              {item.label}
            </button>
          );
        })}
      </nav>

      {sheetStand && (
        <PreorderSheet
          stand={sheetStand}
          promo={state.promos[sheetStand.id]}
          onClose={() => setSheetId(null)}
          onClaim={addClaim}
        />
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-white/60">Vedere participant · în aplicația NIBIRU</p>
        <button
          type="button"
          className="focus-ring rounded-full border border-[#242424] px-4 py-2 text-sm"
          onClick={() => setWide((value) => !value)}
        >
          {wide ? "Rame telefon" : "Ecran lat"}
        </button>
      </div>
      {wide ? (
        <div className="overflow-hidden rounded-[28px] border border-[#242424]">{shell}</div>
      ) : (
        <div className="mx-auto flex h-[min(844px,calc(100vh-148px))] min-h-[620px] w-[min(390px,100%)] flex-col overflow-hidden rounded-[36px] border border-[#242424] bg-black shadow-[0_0_0_8px_#0a0a0a,0_30px_80px_rgba(193,165,252,0.14)]">
          {shell}
        </div>
      )}
    </div>
  );
}

function Chips({ filter, setFilter }: { filter: Filter; setFilter: (filter: Filter) => void }) {
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {FILTERS.map((item) => {
        const active = filter === item.id;
        return (
          <button
            key={item.id}
            type="button"
            className={`focus-ring rounded-full px-3 py-1.5 text-[13px] font-semibold ${
              active ? "bg-[#ffa0d1] text-black" : "border border-[#242424] text-white/80"
            }`}
            onClick={() => setFilter(item.id)}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

function OfferCard({
  stand,
  discount,
  onOpen,
}: {
  stand: Stand;
  discount: number;
  onOpen: (id: string) => void;
}) {
  const wait = displayedWait(stand);
  const free = statusOf(stand) === "green";
  return (
    <article className="flex min-w-[240px] flex-1 flex-col items-start rounded-[24px] border border-[#ff93d9] bg-[#0a0a0a] p-4">
      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#ffa0d1]">Ofertă live · −{discount}%</p>
      <h3 className="mt-1 font-display text-lg font-extrabold uppercase">{stand.name}</h3>
      <p className="mt-1 text-sm text-white/65">
        {formatMin(wait)} · {stand.live.queueCount} în coadă
      </p>
      {free && (
        <p className="mt-2 rounded-full bg-[#74ca3b] px-2 py-0.5 text-[10px] font-bold uppercase text-black">
          Fără coadă · Recomandat
        </p>
      )}
      <button
        type="button"
        className="focus-ring mt-3 rounded-full bg-[#ffa0d1] px-4 py-2 text-sm font-bold text-black"
        onClick={() => onOpen(stand.id)}
      >
        Revendică
      </button>
    </article>
  );
}

function MapTab({
  wide,
  stands,
  visible,
  promos,
  promoState,
  selected,
  onSelect,
  onOpen,
  filter,
  setFilter,
}: {
  wide: boolean;
  stands: Stand[];
  visible: Set<string>;
  promos: Stand[];
  promoState: Record<string, { active: boolean; discount: number }>;
  selected: string | null;
  onSelect: (id: string) => void;
  onOpen: (id: string) => void;
  filter: Filter;
  setFilter: (filter: Filter) => void;
}) {
  const list = stands.filter((stand) => visible.has(stand.id));
  return (
    <div>
      <div className="flex items-end justify-between">
        <h2 className="font-display text-xl font-extrabold uppercase">Hartă aglomerație</h2>
        <button
          type="button"
          className="focus-ring text-sm font-semibold text-[#ffa4d7]"
          onClick={() => setFilter("toate")}
        >
          Vezi toate →
        </button>
      </div>
      <Chips filter={filter} setFilter={setFilter} />
      {promos.length > 0 && (
        <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
          {promos.map((stand) => (
            <OfferCard key={stand.id} stand={stand} discount={promoState[stand.id]?.discount ?? 15} onOpen={onOpen} />
          ))}
        </div>
      )}
      <div className={`mt-3 grid gap-4 ${wide ? "lg:grid-cols-2" : ""}`}>
        <BusynessMap stands={stands} visible={visible} promos={promoState} selected={selected} onSelect={onSelect} />
        <div className="flex flex-col gap-2">
          {list.length === 0 && <p className="text-sm text-white/50">Niciun stand pentru căutarea asta.</p>}
          {list.map((stand) => (
            <StandRow
              key={stand.id}
              stand={stand}
              selected={selected === stand.id}
              discount={promoState[stand.id]?.active ? promoState[stand.id]?.discount : 0}
              onSelect={() => onSelect(stand.id)}
              onOpen={() => onOpen(stand.id)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function StandRow({
  stand,
  selected,
  discount,
  onSelect,
  onOpen,
}: {
  stand: Stand;
  selected: boolean;
  discount: number;
  onSelect: () => void;
  onOpen: () => void;
}) {
  const status = statusOf(stand);
  const wait = displayedWait(stand);
  return (
    <article
      id={`p-${stand.id}`}
      className={`rounded-[24px] border bg-[#111] p-3 ${selected ? "border-[#ff93d9]" : "border-[#242424]"}`}
    >
      <button type="button" className="flex w-full items-start gap-3 text-left" onClick={onSelect}>
        <span className="mt-1 size-3 shrink-0 rounded-full" style={{ background: STATUS_COLOR[status] }} />
        <span className="min-w-0 flex-1">
          <span className="flex items-center justify-between gap-2">
            <span className="font-semibold">{stand.name}</span>
            {discount > 0 && <span className="text-sm font-semibold text-[#ffa4d7]">−{discount}%</span>}
          </span>
          <span className="mt-0.5 block text-xs text-white/50">
            {stand.zone} · {CATEGORY_LABEL[stand.category]}
          </span>
          <span className="mt-1 block text-sm">
            {formatMin(wait)} · {stand.live.queueCount} în coadă
          </span>
          {status === "green" && (
            <span className="mt-2 inline-flex rounded-full bg-[#74ca3b] px-2 py-0.5 text-[10px] font-bold uppercase text-black">
              Fără coadă · Recomandat
            </span>
          )}
          {status !== "green" && (
            <span className="mt-2 inline-flex text-[10px] font-bold uppercase tracking-wide" style={{ color: STATUS_COLOR[status] }}>
              {STATUS_LABEL[status]}
            </span>
          )}
        </span>
      </button>
      <button type="button" className="focus-ring mt-2 text-sm font-semibold text-[#ffa4d7]" onClick={onOpen}>
        {discount > 0 ? "Revendică discount" : stand.priceRon > 0 ? "Comandă rapid" : "Detalii"} →
      </button>
    </article>
  );
}

function HomeTab({
  promos,
  promoState,
  recommended,
  onOpen,
}: {
  promos: Stand[];
  promoState: Record<string, { active: boolean; discount: number }>;
  recommended: Stand[];
  onOpen: (id: string) => void;
}) {
  return (
    <div>
      <p className="text-[13px] font-bold uppercase tracking-[0.12em] text-[#ffa0d1]">Bună, Andrei</p>
      <h2 className="mt-1 font-display text-2xl font-extrabold uppercase">Unde e liber acum</h2>
      {promos.length === 0 ? (
        <p className="mt-3 text-sm text-white/60">Nicio promoție live. Standurile libere sunt marcate pe hartă.</p>
      ) : (
        <div className="mt-3 flex gap-3 overflow-x-auto">
          {promos.map((stand) => (
            <OfferCard key={stand.id} stand={stand} discount={promoState[stand.id]?.discount ?? 15} onOpen={onOpen} />
          ))}
        </div>
      )}
      <h3 className="mb-2 mt-5 font-display text-lg font-extrabold uppercase">Recomandate acum</h3>
      <div className="flex gap-3 overflow-x-auto pb-2">
        {recommended.map((stand) => (
          <button
            key={stand.id}
            type="button"
            className="focus-ring w-40 shrink-0 rounded-[24px] border border-[#242424] bg-[#111] p-3 text-left"
            onClick={() => onOpen(stand.id)}
          >
            <span className="block font-semibold">{stand.name}</span>
            <span className="mt-1 block text-sm text-white/60">{formatMin(displayedWait(stand))}</span>
            <span className="mt-2 inline-flex rounded-full bg-[#74ca3b] px-2 py-0.5 text-[10px] font-bold uppercase text-black">
              Fără coadă · Recomandat
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function TicketsTab({ claims }: { claims: { id: string; standName: string; discount: number; totalRon: number }[] }) {
  return (
    <div>
      <h2 className="font-display text-2xl font-extrabold uppercase">Biletele tale</h2>
      <article className="mt-3 rounded-[24px] border border-[#ff93d9] bg-[#111] p-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#ffa0d1]">Weekend</p>
        <p className="mt-1 font-display text-xl font-extrabold uppercase">NIBIRU Costinești</p>
        <p className="mt-1 text-sm text-white/60">23–26 iulie 2026 · Acces general</p>
        <div className="mt-4 grid grid-cols-8 gap-1">
          {Array.from({ length: 32 }, (_, index) => (
            <span key={index} className={`h-3 rounded-sm ${index % 3 === 0 ? "bg-white" : "bg-white/25"}`} />
          ))}
        </div>
      </article>
      {claims.length > 0 && (
        <div className="mt-4 space-y-2">
          <h3 className="text-sm font-semibold text-white/70">Revendicări demo</h3>
          {claims.map((claim) => (
            <p key={claim.id} className="rounded-2xl border border-[#242424] px-3 py-2 text-sm">
              {claim.standName} · −{claim.discount}% · {claim.totalRon.toLocaleString("ro-RO")} RON
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

function CalendarTab() {
  const slots = [
    ["18:00", "Main Stage", "Deschidere"],
    ["20:30", "Beach Bar", "DJ set pe faleză"],
    ["22:00", "Food Court", "Meniu de noapte"],
  ];
  return (
    <div>
      <h2 className="font-display text-2xl font-extrabold uppercase">Azi la NIBIRU</h2>
      <div className="mt-3 space-y-2">
        {slots.map(([time, place, title]) => (
          <article key={time} className="rounded-[24px] border border-[#242424] bg-[#111] p-4">
            <p className="text-sm text-[#ffa4d7]">{time}</p>
            <p className="font-semibold">{title}</p>
            <p className="text-sm text-white/50">{place}</p>
          </article>
        ))}
      </div>
    </div>
  );
}

function ProfileTab() {
  return (
    <div>
      <h2 className="font-display text-2xl font-extrabold uppercase">Profil</h2>
      <article className="mt-3 rounded-[24px] border border-[#242424] bg-[#111] p-4">
        <p className="font-display text-xl font-extrabold uppercase">Andrei Mihai</p>
        <p className="mt-1 text-sm text-white/55">Participant demo</p>
        <p className="mt-3 text-sm">Brățară cashless · activă</p>
        <p className="mt-1 text-xs text-white/40">Contul e local, doar pentru demonstrație.</p>
      </article>
    </div>
  );
}
