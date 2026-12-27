"use client";

import {
  createContext,
  useContext,
  useLayoutEffect,
  useState,
  type ReactNode,
} from "react";
import { useBorealAtmosphereState } from "@/components/boreal/BorealAtmosphereContext";

// Scoped to the current document, shared by the home page and case studies.
// Only the active demo rerenders while dragging, never the whole portfolio.
const Memory = createContext<Map<string, unknown> | null>(null);

export const ARCHIVE_RETURN_KEY = "archive-return";

export interface ArchiveReturnState {
  search: string;
  cardPath: string | null;
  focusOnReturn: boolean;
}

export function DemoSession({ children }: { children: ReactNode }) {
  const [memory] = useState(() => new Map<string, unknown>());
  const { motionPaused, stoked } = useBorealAtmosphereState();
  return (
    <Memory.Provider value={memory}>
      <div
        className="winter-session"
        data-paused={motionPaused}
        data-hearth={stoked}
      >
        {children}
      </div>
    </Memory.Provider>
  );
}

export function useDemoMemory() {
  return useContext(Memory);
}

export function useDemoState<T>(key: string, initial: T) {
  const memory = useContext(Memory);
  const [value, update] = useState<T>(() =>
    memory?.has(key) ? (memory.get(key) as T) : initial,
  );
  useLayoutEffect(() => {
    memory?.set(key, value);
  }, [key, value, memory]);
  return [value, update] as const;
}
