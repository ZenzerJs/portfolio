"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type MutableRefObject,
  type ReactNode,
} from "react";
import {
  AURORA_PRESET_STRENGTH,
  DEFAULT_AURORA_TINT,
  getAuroraPreset,
  type AuroraIntensity,
  type RgbColor,
  type SnowMode,
} from "@/components/boreal/types";

export { DEFAULT_AURORA_TINT };

export const MOTION_PAUSED_STORAGE_KEY = "boreal-motion-paused";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const AURORA_CYCLE: AuroraIntensity[] = ["quiet", "balanced", "vivid"];

const motionPausedListeners = new Set<() => void>();
let fallbackMotionPaused = false;

function readStoredMotionPaused(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = window.localStorage.getItem(MOTION_PAUSED_STORAGE_KEY);
    if (raw === null) return fallbackMotionPaused;
    return raw === "true";
  } catch {
    return fallbackMotionPaused;
  }
}

function writeStoredMotionPaused(next: boolean): void {
  fallbackMotionPaused = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(MOTION_PAUSED_STORAGE_KEY, String(next));
    } catch {
      // Storage may be unavailable in restricted contexts; in-memory fallback stays updated.
    }
  }
  for (const listener of motionPausedListeners) {
    listener();
  }
}

function subscribeMotionPaused(callback: () => void): () => void {
  motionPausedListeners.add(callback);
  if (typeof window === "undefined") {
    return () => {
      motionPausedListeners.delete(callback);
    };
  }
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === MOTION_PAUSED_STORAGE_KEY) {
      callback();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    motionPausedListeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

function getReducedMotionSnapshot(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

function subscribeReducedMotion(callback: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const mq = window.matchMedia(REDUCED_MOTION_QUERY);
  mq.addEventListener("change", callback);
  return () => {
    mq.removeEventListener("change", callback);
  };
}

function getFalseServerSnapshot(): boolean {
  return false;
}

export interface BorealAtmosphereStateValue {
  motionPaused: boolean;
  osReducedMotion: boolean;
  auroraStrength: number;
  aurora: AuroraIntensity;
  snow: SnowMode;
  stoked: boolean;
}

export interface BorealAtmosphereActionsValue {
  setAuroraStrength: (value: number) => void;
  auroraStrengthRef: MutableRefObject<number>;
  cycleAurora: () => void;
  toggleSnow: () => void;
  toggleStoked: () => void;
  toggleMotionPaused: () => void;
  motionPausedRef: MutableRefObject<boolean>;
  auroraTintRef: MutableRefObject<RgbColor>;
  setAuroraTint: (rgb: RgbColor | null, owner?: string) => void;
  stokedRef: MutableRefObject<boolean>;
  snowRef: MutableRefObject<SnowMode>;
  subscribeAtmosphereChange: (listener: () => void) => () => void;
}

type BorealAtmosphereContextValue = BorealAtmosphereStateValue &
  BorealAtmosphereActionsValue;

const BorealAtmosphereStateContext =
  createContext<BorealAtmosphereStateValue | null>(null);
const BorealAtmosphereActionsContext =
  createContext<BorealAtmosphereActionsValue | null>(null);

export function BorealAtmosphereProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [auroraStrength, setAuroraStrengthState] = useState<number>(60);
  const [snow, setSnow] = useState<SnowMode>("flurry");
  const [stoked, setStoked] = useState(false);

  const userMotionPaused = useSyncExternalStore(
    subscribeMotionPaused,
    readStoredMotionPaused,
    getFalseServerSnapshot,
  );
  const osReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getFalseServerSnapshot,
  );
  const motionPaused = userMotionPaused || osReducedMotion;

  const motionPausedRef = useRef(motionPaused);
  const osReducedMotionRef = useRef(osReducedMotion);
  const auroraStrengthRef = useRef<number>(60);
  const auroraTintRef = useRef<RgbColor>([...DEFAULT_AURORA_TINT]);
  const tintOwnerRef = useRef<string | null>(null);
  const stokedRef = useRef(false);
  const snowRef = useRef<SnowMode>("flurry");
  const listenersRef = useRef<Set<() => void>>(new Set());
  const isFirstAtmosphereEffectRef = useRef(true);

  const notifyListeners = useCallback(() => {
    for (const listener of listenersRef.current) {
      listener();
    }
  }, []);

  const subscribeAtmosphereChange = useCallback((listener: () => void) => {
    listenersRef.current.add(listener);
    return () => {
      listenersRef.current.delete(listener);
    };
  }, []);

  useEffect(() => {
    auroraStrengthRef.current = auroraStrength;
    motionPausedRef.current = motionPaused;
    osReducedMotionRef.current = osReducedMotion;
    snowRef.current = snow;
    stokedRef.current = stoked;

    if (isFirstAtmosphereEffectRef.current) {
      isFirstAtmosphereEffectRef.current = false;
      return;
    }

    notifyListeners();
  }, [auroraStrength, snow, stoked, motionPaused, osReducedMotion, notifyListeners]);

  const setAuroraStrength = useCallback((value: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(value)));
    auroraStrengthRef.current = clamped;
    setAuroraStrengthState(clamped);
  }, []);

  const cycleAurora = useCallback(() => {
    setAuroraStrengthState((prev) => {
      const currentPreset = getAuroraPreset(prev);
      const idx = AURORA_CYCLE.indexOf(currentPreset);
      const nextPreset = AURORA_CYCLE[(idx + 1) % AURORA_CYCLE.length];
      const nextStrength = AURORA_PRESET_STRENGTH[nextPreset];
      auroraStrengthRef.current = nextStrength;
      return nextStrength;
    });
  }, []);

  const toggleSnow = useCallback(() => {
    setSnow((prev) => {
      const next = prev === "flurry" ? "still" : "flurry";
      snowRef.current = next;
      return next;
    });
  }, []);

  const toggleStoked = useCallback(() => {
    setStoked((prev) => {
      const next = !prev;
      stokedRef.current = next;
      return next;
    });
  }, []);

  const toggleMotionPaused = useCallback(() => {
    if (osReducedMotionRef.current) return;
    const next = !readStoredMotionPaused();
    motionPausedRef.current = next;
    writeStoredMotionPaused(next);
  }, []);

  const setAuroraTint = useCallback(
    (rgb: RgbColor | null, owner?: string) => {
      if (rgb === null) {
        // Prevent an unmounting card from clearing a page-owned tint.
        if (owner && tintOwnerRef.current && tintOwnerRef.current !== owner) {
          return;
        }
        auroraTintRef.current = [...DEFAULT_AURORA_TINT];
        tintOwnerRef.current = null;
        notifyListeners();
        return;
      }

      auroraTintRef.current = [rgb[0], rgb[1], rgb[2]];
      tintOwnerRef.current = owner ?? null;
      notifyListeners();
    },
    [notifyListeners],
  );

  const aurora = getAuroraPreset(auroraStrength);

  const stateValue = useMemo<BorealAtmosphereStateValue>(
    () => ({
      auroraStrength,
      aurora,
      snow,
      stoked,
      motionPaused,
      osReducedMotion,
    }),
    [auroraStrength, aurora, snow, stoked, motionPaused, osReducedMotion],
  );

  const actionsValue = useMemo<BorealAtmosphereActionsValue>(
    () => ({
      setAuroraStrength,
      auroraStrengthRef,
      cycleAurora,
      toggleSnow,
      toggleStoked,
      toggleMotionPaused,
      auroraTintRef,
      setAuroraTint,
      stokedRef,
      snowRef,
      motionPausedRef,
      subscribeAtmosphereChange,
    }),
    [
      setAuroraStrength,
      cycleAurora,
      toggleSnow,
      toggleStoked,
      toggleMotionPaused,
      setAuroraTint,
      subscribeAtmosphereChange,
    ],
  );

  return (
    <BorealAtmosphereActionsContext.Provider value={actionsValue}>
      <BorealAtmosphereStateContext.Provider value={stateValue}>
        {children}
      </BorealAtmosphereStateContext.Provider>
    </BorealAtmosphereActionsContext.Provider>
  );
}

export function useBorealAtmosphereState(): BorealAtmosphereStateValue {
  const ctx = useContext(BorealAtmosphereStateContext);
  if (!ctx) {
    throw new Error(
      "useBorealAtmosphereState must be used inside BorealAtmosphereProvider",
    );
  }
  return ctx;
}

export function useBorealAtmosphereActions(): BorealAtmosphereActionsValue {
  const ctx = useContext(BorealAtmosphereActionsContext);
  if (!ctx) {
    throw new Error(
      "useBorealAtmosphereActions must be used inside BorealAtmosphereProvider",
    );
  }
  return ctx;
}

export function useBorealAtmosphere(): BorealAtmosphereContextValue {
  const state = useBorealAtmosphereState();
  const actions = useBorealAtmosphereActions();
  return useMemo(() => ({ ...state, ...actions }), [state, actions]);
}
