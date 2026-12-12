import { createContext, useContext, useEffect, useReducer, type ReactNode } from "react";
import { createStands, seedWaitTrail, STAND_IDS } from "../data/stands";
import { displayedWait, statusFromWait } from "../lib/metrics";
import type { AppState, Stand } from "../types";

const STORAGE_KEY = "nibiru-queue-demo-v5";

type Action =
  | { type: "tick"; now: string }
  | { type: "toggle-sim" }
  | { type: "toggle-action"; id: string }
  | { type: "open-camera"; standId: string | null }
  | { type: "reset"; now: string };

function seed(now = new Date().toISOString()): AppState {
  const stands = createStands(now);
  return {
    stands,
    liveSim: true,
    waitTrail: seedWaitTrail(stands),
    appliedActionIds: [],
    cameraStandId: null,
    showStartedAt: Date.now(),
    updatedAt: now,
  };
}

function cloneStands(stands: Stand[]): Stand[] {
  return stands.map((stand) => ({
    ...stand,
    live: {
      ...stand.live,
      products: stand.live.products.map((product) => ({ ...product })),
      camera: { ...stand.live.camera },
    },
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
  stand.live.camera.status = statusFromWait(stand.live.queueCount / lambda);
  stand.live.camera.rawDetectorCount = Math.max(
    0,
    Math.round(stand.live.queueCount / Math.max(0.01, stand.live.camera.calibrationFactor)),
  );
  stand.live.camera.updatedAt = now;
}

function pushWait(trail: Record<string, number[]>, stand: Stand) {
  const wait = Math.round(displayedWait(stand) * 10) / 10;
  const prev = trail[stand.id] ?? [];
  trail[stand.id] = [...prev, wait].slice(-8);
}

function liveIsUsable(stand: Stand | undefined): stand is Stand {
  const status = stand?.live?.camera?.status;
  return !!stand?.live && (status === "green" || status === "yellow" || status === "red");
}

function mergeProducts(fresh: Stand, prev: Stand): Stand["live"]["products"] {
  if (!Array.isArray(prev.live.products)) return fresh.live.products;
  const saved = new Map(prev.live.products.map((product) => [product.id, product]));
  return fresh.live.products.map((product) => {
    const old = saved.get(product.id);
    if (!old || typeof old.unitsSold !== "number" || typeof old.units15 !== "number") return product;
    return {
      ...product,
      unitsSold: Math.max(0, Math.round(old.unitsSold)),
      units15: Math.max(0, Math.round(old.units15)),
    };
  });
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
          products: mergeProducts(stand, prev),
          camera: {
            ...stand.live.camera,
            ...prev.live.camera,
            online: prev.live.camera.online !== false,
          },
        },
      };
    });
    const appliedActionIds = Array.isArray(saved.appliedActionIds)
      ? saved.appliedActionIds.filter((id): id is string => typeof id === "string")
      : [];
    const waitTrail = { ...fresh.waitTrail };
    if (saved.waitTrail && typeof saved.waitTrail === "object") {
      for (const id of STAND_IDS) {
        const series = saved.waitTrail[id];
        if (Array.isArray(series) && series.every((value) => typeof value === "number")) {
          waitTrail[id] = series.slice(-8);
        }
      }
    }
    return {
      ...fresh,
      stands,
      waitTrail,
      appliedActionIds,
      cameraStandId: null,
      liveSim: saved.liveSim ?? true,
      showStartedAt: typeof saved.showStartedAt === "number" ? saved.showStartedAt : fresh.showStartedAt,
      updatedAt: typeof saved.updatedAt === "string" ? saved.updatedAt : fresh.updatedAt,
    };
  } catch {
    return fresh;
  }
}

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case "toggle-sim":
      return { ...state, liveSim: !state.liveSim };
    case "toggle-action": {
      const has = state.appliedActionIds.includes(action.id);
      return {
        ...state,
        appliedActionIds: has
          ? state.appliedActionIds.filter((id) => id !== action.id)
          : [...state.appliedActionIds, action.id],
      };
    }
    case "open-camera":
      return { ...state, cameraStandId: action.standId };
    case "reset":
      return seed(action.now);
    case "tick": {
      if (!state.liveSim) return state;
      const stands = cloneStands(state.stands);
      const waitTrail = { ...state.waitTrail };
      for (const stand of stands) {
        const base = stand.baseline;
        stand.live.queueCount = clamp(
          jitterToward(stand.live.queueCount, base.queueCount, stand.live.queueCount > 18 ? 3 : 2),
          0,
          80,
        );
        stand.live.ordersPlaced15 = clamp(jitterToward(stand.live.ordersPlaced15, base.ordersPlaced15, 4), 0, 400);
        stand.live.ordersPicked15 = Math.min(
          stand.live.ordersPlaced15,
          clamp(jitterToward(stand.live.ordersPicked15, base.ordersPicked15, 3), 0, 400),
        );
        stand.live.cameraServed15 = clamp(jitterToward(stand.live.cameraServed15, base.cameraServed15, 3), 0, 400);
        for (const product of stand.live.products) {
          product.units15 = clamp(jitterToward(product.units15, product.baseline15, 3), 0, 400);
          if (Math.random() < 0.4) product.unitsSold += 1;
        }
        refreshCamera(stand, action.now);
        pushWait(waitTrail, stand);
      }
      return { ...state, stands, waitTrail, updatedAt: action.now };
    }
    default:
      return state;
  }
}

type StoreValue = {
  state: AppState;
  toggleSim: () => void;
  toggleAction: (id: string) => void;
  openCamera: (standId: string | null) => void;
  reset: () => void;
};

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, hydrate);

  useEffect(() => {
    const persisted = { ...state, cameraStandId: null };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
  }, [state]);

  useEffect(() => {
    if (!state.liveSim) return;
    const id = window.setInterval(() => {
      dispatch({ type: "tick", now: new Date().toISOString() });
    }, 1800);
    return () => window.clearInterval(id);
  }, [state.liveSim]);

  const value: StoreValue = {
    state,
    toggleSim: () => dispatch({ type: "toggle-sim" }),
    toggleAction: (id) => dispatch({ type: "toggle-action", id }),
    openCamera: (standId) => dispatch({ type: "open-camera", standId }),
    reset: () => dispatch({ type: "reset", now: new Date().toISOString() }),
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const value = useContext(StoreContext);
  if (!value) throw new Error("useStore trebuie folosit în StoreProvider");
  return value;
}
