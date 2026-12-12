import { createContext, useContext, useEffect, useReducer, type ReactNode } from "react";
import { createStands, STAND_IDS } from "../data/stands";
import { applyPayload, findStandIndex } from "../lib/telemetry";
import { displayedWait, statusFromWait } from "../lib/metrics";
import type { AppState, CameraPayload, Claim, Delta, Mode, Promo, Stand } from "../types";

const STORAGE_KEY = "nibiru-queue-demo-v1";

type Action =
  | { type: "tick"; now: string }
  | { type: "set-mode"; mode: Mode }
  | { type: "set-discount"; id: string; discount: number }
  | { type: "toggle-promo"; id: string }
  | { type: "toggle-sim" }
  | { type: "toggle-redistribute" }
  | { type: "apply-poc"; readings: CameraPayload[]; now: string }
  | { type: "set-poc-message"; message: string }
  | { type: "restore-sim"; now: string }
  | { type: "add-claim"; claim: Claim }
  | { type: "reset"; now: string };

function seed(now = new Date().toISOString()): AppState {
  const stands = createStands(now);
  const promos: Record<string, Promo> = {};
  for (const stand of stands) promos[stand.id] = { active: false, discount: 15 };
  return {
    mode: "ops",
    stands,
    promos,
    liveSim: true,
    redistribute: false,
    telemetrySource: "sim",
    pocMessage: "",
    shiftSummary: "",
    deltas: {},
    claims: [],
    updatedAt: now,
  };
}

function cloneStands(stands: Stand[]): Stand[] {
  return stands.map((stand) => ({
    ...stand,
    live: { ...stand.live, camera: { ...stand.live.camera } },
  }));
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function jitterToward(current: number, baseline: number, amplitude: number): number {
  const noise = (Math.random() - 0.5) * amplitude;
  return Math.round(current + noise + (baseline - current) * 0.22);
}

function refreshCamera(stand: Stand, now: string) {
  const lambda = Math.max(0.2, stand.live.serviceRatePerMin);
  stand.live.camera.reportedWait = null;
  stand.live.camera.status = statusFromWait(stand.live.queueCount / lambda);
  stand.live.camera.rawDetectorCount = Math.max(
    0,
    Math.round(stand.live.queueCount / Math.max(0.01, stand.live.camera.calibrationFactor)),
  );
  stand.live.camera.updatedAt = now;
}

function liveIsUsable(stand: Stand | undefined): stand is Stand {
  const status = stand?.live?.camera?.status;
  return !!stand?.live && (status === "green" || status === "yellow" || status === "red");
}

function hydrate(): AppState {
  const fresh = seed();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fresh;
    const saved = JSON.parse(raw) as Partial<AppState>;
    if (!Array.isArray(saved.stands)) return fresh;
    const savedById = new Map(saved.stands.map((stand) => [stand.id, stand]));
    const stands = fresh.stands.map((stand) => {
      const prev = savedById.get(stand.id);
      if (!liveIsUsable(prev)) return stand;
      return {
        ...stand,
        live: {
          ...stand.live,
          ...prev.live,
          camera: { ...stand.live.camera, ...prev.live.camera },
        },
      };
    });
    const promos = { ...fresh.promos };
    if (saved.promos) {
      for (const id of STAND_IDS) {
        const promo = saved.promos[id];
        if (!promo || typeof promo.discount !== "number") continue;
        promos[id] = {
          active: !!promo.active,
          discount: clamp(Math.round(promo.discount / 5) * 5, 5, 30),
        };
      }
    }
    return {
      ...fresh,
      mode: saved.mode === "participant" ? "participant" : "ops",
      stands,
      promos,
      liveSim: saved.liveSim ?? true,
      redistribute: !!saved.redistribute,
      telemetrySource: saved.telemetrySource === "poc" ? "poc" : "sim",
      pocMessage: typeof saved.pocMessage === "string" ? saved.pocMessage : "",
      shiftSummary: typeof saved.shiftSummary === "string" ? saved.shiftSummary : "",
      claims: Array.isArray(saved.claims) ? saved.claims : [],
      updatedAt: typeof saved.updatedAt === "string" ? saved.updatedAt : fresh.updatedAt,
      deltas: {},
    };
  } catch {
    return fresh;
  }
}

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case "set-mode":
      return { ...state, mode: action.mode };
    case "set-discount": {
      const current = state.promos[action.id];
      if (!current) return state;
      return {
        ...state,
        promos: {
          ...state.promos,
          [action.id]: { ...current, discount: clamp(action.discount, 5, 30) },
        },
      };
    }
    case "toggle-promo": {
      const current = state.promos[action.id];
      if (!current) return state;
      return {
        ...state,
        promos: { ...state.promos, [action.id]: { ...current, active: !current.active } },
      };
    }
    case "toggle-sim":
      return {
        ...state,
        liveSim: !state.liveSim,
        pocMessage:
          state.telemetrySource === "poc"
            ? "Simularea de zgomot stă oprită cât timp cozile vin din POC. Redistribuirea încă poate rula."
            : state.pocMessage,
      };
    case "toggle-redistribute": {
      const on = !state.redistribute;
      const anyPromo = Object.values(state.promos).some((promo) => promo.active);
      return {
        ...state,
        redistribute: on,
        deltas: {},
        shiftSummary: !on
          ? ""
          : anyPromo
            ? "Redistribuire pornită. Oamenii și comenzile se mută spre standul cu discount."
            : "Activează un discount pe un stand liber, apoi redistribuirea mută coada către el.",
      };
    }
    case "set-poc-message":
      return { ...state, pocMessage: action.message };
    case "apply-poc": {
      const stands = cloneStands(state.stands);
      const unknown: string[] = [];
      const used = new Set<string>();
      let matched = 0;
      let clockFallback = false;
      for (const reading of action.readings) {
        const index = findStandIndex(stands, reading);
        if (index < 0) {
          unknown.push(reading.stand_id);
          continue;
        }
        if (used.has(stands[index].id)) continue;
        used.add(stands[index].id);
        const applied = applyPayload(stands[index], reading, action.now);
        stands[index] = applied.stand;
        clockFallback = clockFallback || applied.clockFallback;
        matched += 1;
      }
      if (matched === 0) {
        return {
          ...state,
          pocMessage: `Niciun stand potrivit. Necunoscute: ${unknown.join(", ") || "—"}. Id-uri: ${STAND_IDS.join(", ")}.`,
        };
      }
      const noun = matched === 1 ? "stand" : "standuri";
      const ignored = unknown.length ? ` Ignorate: ${unknown.join(", ")}.` : "";
      const clock = clockFallback ? " Unele citiri nu aveau updated_at ISO — am pus timpul local." : "";
      return {
        ...state,
        stands,
        telemetrySource: "poc",
        liveSim: false,
        redistribute: false,
        shiftSummary: "",
        deltas: {},
        updatedAt: action.now,
        pocMessage: `Aplicat pe ${matched} ${noun}. Simularea live e oprită.${ignored}${clock}`,
      };
    }
    case "restore-sim": {
      const fresh = createStands(action.now);
      return {
        ...state,
        stands: fresh,
        telemetrySource: "sim",
        liveSim: true,
        redistribute: false,
        shiftSummary: "",
        deltas: {},
        updatedAt: action.now,
        pocMessage: "Simulare demo repornită de la valorile de bază.",
      };
    }
    case "add-claim":
      return { ...state, claims: [...state.claims, action.claim] };
    case "reset":
      return seed(action.now);
    case "tick": {
      const stands = cloneStands(state.stands);
      const deltas: Record<string, Delta> = {};
      const addDelta = (id: string, queue: number, orders: number) => {
        const prev = deltas[id] ?? { queue: 0, orders: 0 };
        deltas[id] = { queue: prev.queue + queue, orders: prev.orders + orders };
      };

      if (state.liveSim && state.telemetrySource === "sim" && !state.redistribute) {
        for (const stand of stands) {
          const beforeQueue = stand.live.queueCount;
          const beforeOrders = stand.live.ordersPlaced15;
          const base = stand.baseline;
          stand.live.queueCount = clamp(jitterToward(beforeQueue, base.queueCount, beforeQueue > 18 ? 3 : 2), 0, 80);
          stand.live.ordersPlaced15 = clamp(jitterToward(beforeOrders, base.ordersPlaced15, 4), 0, 400);
          stand.live.ordersPicked15 = Math.min(
            stand.live.ordersPlaced15,
            clamp(jitterToward(stand.live.ordersPicked15, base.ordersPicked15, 3), 0, 400),
          );
          stand.live.cameraServed15 = clamp(jitterToward(stand.live.cameraServed15, base.cameraServed15, 3), 0, 400);
          refreshCamera(stand, action.now);
          addDelta(stand.id, stand.live.queueCount - beforeQueue, stand.live.ordersPlaced15 - beforeOrders);
        }
        return { ...state, stands, deltas: {}, shiftSummary: "", updatedAt: action.now };
      }

      if (!state.redistribute) return state;

      const active = stands.filter((stand) => state.promos[stand.id]?.active);
      if (active.length === 0) {
        return {
          ...state,
          shiftSummary: "Activează un discount pe un stand liber, apoi redistribuirea mută coada către el.",
          deltas: {},
          updatedAt: action.now,
        };
      }

      const donors = stands
        .filter((stand) => !state.promos[stand.id]?.active && displayedWait(stand) >= 10 && stand.live.queueCount > 12)
        .sort((a, b) => displayedWait(b) - displayedWait(a))
        .slice(0, 2);

      let moved = 0;
      const donorNames: string[] = [];
      for (const donor of donors) {
        const take = Math.min(2, donor.live.queueCount - 12);
        if (take <= 0) continue;
        donor.live.queueCount -= take;
        donor.live.ordersPlaced15 = Math.max(donor.live.ordersPicked15, donor.live.ordersPlaced15 - 1);
        refreshCamera(donor, action.now);
        addDelta(donor.id, -take, -1);
        moved += take;
        donorNames.push(donor.name);
      }

      const share = Math.max(1, Math.round(moved / active.length));
      for (const target of active) {
        const room = Math.max(0, 48 - target.live.shiftedIn);
        const gain = Math.min(moved === 0 ? 0 : share, room, 5);
        const queueAdd = target.live.queueCount < 6 ? 1 : 0;
        if (gain > 0) {
          target.live.ordersPlaced15 += gain;
          target.live.ordersPicked15 += Math.max(0, gain - 1);
          target.live.cameraServed15 += Math.max(0, gain - 1);
          target.live.shiftedIn += gain;
        }
        target.live.queueCount += queueAdd;
        refreshCamera(target, action.now);
        addDelta(target.id, queueAdd, gain);
      }

      const targets = active.map((stand) => stand.name).join(" și ");
      const summary =
        moved > 0
          ? `${moved} persoane pleacă de la ${donorNames.join(" și ")} spre ${targets}. Comenzile urmează promoția.`
          : `Coada s-a așezat. ${targets} rămâne standul recomandat.`;

      return { ...state, stands, deltas, shiftSummary: summary, updatedAt: action.now };
    }
    default:
      return state;
  }
}

type StoreValue = {
  state: AppState;
  setMode: (mode: Mode) => void;
  setDiscount: (id: string, discount: number) => void;
  togglePromo: (id: string) => void;
  toggleSim: () => void;
  toggleRedistribute: () => void;
  applyPoc: (readings: CameraPayload[]) => void;
  setPocMessage: (message: string) => void;
  restoreSim: () => void;
  addClaim: (claim: Omit<Claim, "id" | "at">) => void;
  reset: () => void;
};

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, hydrate);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  useEffect(() => {
    const sim = state.liveSim && state.telemetrySource === "sim";
    if (!sim && !state.redistribute) return;
    const id = window.setInterval(() => {
      dispatch({ type: "tick", now: new Date().toISOString() });
    }, 1800);
    return () => window.clearInterval(id);
  }, [state.liveSim, state.redistribute, state.telemetrySource]);

  const value: StoreValue = {
    state,
    setMode: (mode) => dispatch({ type: "set-mode", mode }),
    setDiscount: (id, discount) => dispatch({ type: "set-discount", id, discount }),
    togglePromo: (id) => dispatch({ type: "toggle-promo", id }),
    toggleSim: () => dispatch({ type: "toggle-sim" }),
    toggleRedistribute: () => dispatch({ type: "toggle-redistribute" }),
    applyPoc: (readings) => dispatch({ type: "apply-poc", readings, now: new Date().toISOString() }),
    setPocMessage: (message) => dispatch({ type: "set-poc-message", message }),
    restoreSim: () => dispatch({ type: "restore-sim", now: new Date().toISOString() }),
    addClaim: (claim) =>
      dispatch({
        type: "add-claim",
        claim: { ...claim, id: crypto.randomUUID(), at: new Date().toISOString() },
      }),
    reset: () => dispatch({ type: "reset", now: new Date().toISOString() }),
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const value = useContext(StoreContext);
  if (!value) throw new Error("useStore trebuie folosit în StoreProvider");
  return value;
}
