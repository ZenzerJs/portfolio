"use client";

export interface DocumentLayoutSnapshot {
  docHeight: number;
  viewportHeight: number;
  scrollY: number;
}

export type DocumentLayoutListener = (snapshot: DocumentLayoutSnapshot) => void;

const listeners = new Set<DocumentLayoutListener>();
let resizeObserver: ResizeObserver | null = null;
let rafId: number | null = null;
let isWindowListening = false;

function flushDocumentLayout() {
  rafId = null;
  if (typeof window === "undefined" || listeners.size === 0) return;

  const snapshot: DocumentLayoutSnapshot = {
    docHeight: document.documentElement.scrollHeight,
    viewportHeight: window.innerHeight,
    scrollY: window.scrollY,
  };

  for (const listener of Array.from(listeners)) {
    if (listeners.has(listener)) {
      listener(snapshot);
    }
  }
}

export function scheduleDocumentLayoutMeasure() {
  if (typeof window === "undefined" || listeners.size === 0 || rafId !== null) {
    return;
  }
  rafId = window.requestAnimationFrame(flushDocumentLayout);
}

/**
 * Subscribes to coordinated document-level layout measurements backed by a
 * single shared ResizeObserver on `document.documentElement`, a single passive
 * window resize listener, and a single coalesced animation frame pass.
 */
export function subscribeDocumentLayout(
  listener: DocumentLayoutListener,
): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  listeners.add(listener);

  if (listeners.size === 1) {
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        scheduleDocumentLayoutMeasure();
      });
      resizeObserver.observe(document.documentElement);
    }

    window.addEventListener("resize", scheduleDocumentLayoutMeasure, {
      passive: true,
    });
    isWindowListening = true;
  }

  scheduleDocumentLayoutMeasure();

  return () => {
    listeners.delete(listener);

    if (listeners.size === 0) {
      resizeObserver?.disconnect();
      resizeObserver = null;

      if (isWindowListening) {
        window.removeEventListener("resize", scheduleDocumentLayoutMeasure);
        isWindowListening = false;
      }

      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    }
  };
}
