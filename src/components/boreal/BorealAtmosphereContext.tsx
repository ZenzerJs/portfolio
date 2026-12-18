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

interface BorealAtmosphereContextValue {
  auroraStrength: number;
  setAuroraStrength: (value: number) => void;
  auroraStrengthRef: MutableRefObject<number>;
  aurora: AuroraIntensity;
  cycleAurora: () => void;
  snow: SnowMode;
  toggleSnow: () => void;
  stoked: boolean;
  toggleStoked: () => void;
  auroraTintRef: MutableRefObject<RgbColor>;
  setAuroraTint: (rgb: RgbColor | null, owner?: string) => void;
  stokedRef: MutableRefObject<boolean>;
  motionPaused: boolean;
  motionPausedRef: MutableRefObject<boolean>;
  osReducedMotion: boolean;
  toggleMotionPaused: () => void;
}

const BorealAtmosphereContext =
  createContext<BorealAtmosphereContextValue | null>(null);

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

  const auroraStrengthRef = useRef<number>(60);
  const auroraTintRef = useRef<RgbColor>([...DEFAULT_AURORA_TINT]);
  const tintOwnerRef = useRef<string | null>(null);
  const stokedRef = useRef(false);
  const motionPausedRef = useRef(false);
  const osReducedMotionRef = useRef(false);

  useEffect(() => {
    auroraStrengthRef.current = auroraStrength;
  }, [auroraStrength]);

  useEffect(() => {
    stokedRef.current = stoked;
  }, [stoked]);

  useEffect(() => {
    motionPausedRef.current = motionPaused;
  }, [motionPaused]);

  useEffect(() => {
    osReducedMotionRef.current = osReducedMotion;
  }, [osReducedMotion]);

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
    setSnow((prev) => (prev === "flurry" ? "still" : "flurry"));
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

  const setAuroraTint = useCallback((rgb: RgbColor | null, owner?: string) => {
    if (rgb === null) {
      // Prevent an unmounting card from clearing a page-owned tint.
      if (owner && tintOwnerRef.current && tintOwnerRef.current !== owner) {
        return;
      }
      auroraTintRef.current = [...DEFAULT_AURORA_TINT];
      tintOwnerRef.current = null;
      return;
    }

    auroraTintRef.current = [rgb[0], rgb[1], rgb[2]];
    tintOwnerRef.current = owner ?? null;
  }, []);

  const aurora = getAuroraPreset(auroraStrength);

  const value = useMemo<BorealAtmosphereContextValue>(
    () => ({
      auroraStrength,
      setAuroraStrength,
      auroraStrengthRef,
      aurora,
      cycleAurora,
      snow,
      toggleSnow,
      stoked,
      toggleStoked,
      auroraTintRef,
      setAuroraTint,
      stokedRef,
      motionPaused,
      motionPausedRef,
      osReducedMotion,
      toggleMotionPaused,
    }),
    [
      auroraStrength,
      setAuroraStrength,
      aurora,
      cycleAurora,
      snow,
      toggleSnow,
      stoked,
      toggleStoked,
      setAuroraTint,
      motionPaused,
      osReducedMotion,
      toggleMotionPaused,
    ],
  );

  return (
    <BorealAtmosphereContext.Provider value={value}>
      {children}
    </BorealAtmosphereContext.Provider>
  );
}

export function useBorealAtmosphere() {
  const ctx = useContext(BorealAtmosphereContext);
  if (!ctx) {
    throw new Error(
      "useBorealAtmosphere must be used inside BorealAtmosphereProvider",
    );
  }
  return ctx;
}
