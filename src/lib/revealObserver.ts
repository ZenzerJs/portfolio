export interface OneShotRevealOptions {
  /**
   * Fraction of window.innerHeight above which elements are considered
   * already in view on mount and left cleanly at rest (default: 0.96).
   */
  viewportRatio?: number;
  /**
   * IntersectionObserver rootMargin (default: "0px 0px -4% 0px").
   */
  rootMargin?: string;
}

type RevealCallback = (immediate: boolean) => void;

interface ObserverPoolEntry {
  observer: IntersectionObserver;
  callbacks: Map<Element, RevealCallback>;
}

const observerPool = new Map<string, ObserverPoolEntry>();

export function isReducedMotionPreferred(): boolean {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getSharedObserver(rootMargin: string): ObserverPoolEntry {
  const existing = observerPool.get(rootMargin);
  if (existing) return existing;

  const callbacks = new Map<Element, RevealCallback>();
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const cb = callbacks.get(entry.target);
        if (!cb) continue;

        const scrolledPastAbove = entry.boundingClientRect.bottom <= 0;
        const enteredOrAbove =
          entry.isIntersecting ||
          scrolledPastAbove ||
          entry.boundingClientRect.top < window.innerHeight;

        if (enteredOrAbove) {
          callbacks.delete(entry.target);
          observer.unobserve(entry.target);
          cb(scrolledPastAbove);
        }
      }
    },
    {
      rootMargin,
      threshold: 0,
    },
  );

  const poolEntry: ObserverPoolEntry = { observer, callbacks };
  observerPool.set(rootMargin, poolEntry);
  return poolEntry;
}

/**
 * Observes an element for a one-shot entrance reveal.
 * Returns null if the element should remain immediately at rest (reduced motion,
 * already within/above the mount viewport threshold, or IntersectionObserver unavailable).
 * Otherwise returns a cleanup function that unobserves the element.
 */
export function observeOneShotReveal(
  element: Element,
  onReveal: RevealCallback,
  options: OneShotRevealOptions = {},
): (() => void) | null {
  if (typeof window === "undefined") return null;
  if (isReducedMotionPreferred()) return null;

  const viewportRatio = options.viewportRatio ?? 0.96;
  const rect = element.getBoundingClientRect();
  if (rect.top < window.innerHeight * viewportRatio) {
    return null;
  }

  if (typeof IntersectionObserver === "undefined") {
    return null;
  }

  const rootMargin = options.rootMargin ?? "0px 0px -4% 0px";
  const poolEntry = getSharedObserver(rootMargin);
  poolEntry.callbacks.set(element, onReveal);
  poolEntry.observer.observe(element);

  return () => {
    poolEntry.callbacks.delete(element);
    poolEntry.observer.unobserve(element);
  };
}

/**
 * Schedules cleanup of a reveal state once its CSS transition settles,
 * with a timeout fallback so elements never remain stuck if transitionend is skipped.
 */
export function scheduleRevealCleanup(
  element: HTMLElement,
  durationMs: number,
  delayMs: number,
  onDone: () => void,
): () => void {
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    element.removeEventListener("transitionend", onTransitionEnd);
    window.clearTimeout(timerId);
    onDone();
  };

  const onTransitionEnd = (event: TransitionEvent) => {
    if (event.target === element) {
      finish();
    }
  };

  element.addEventListener("transitionend", onTransitionEnd);
  const timerId = window.setTimeout(finish, durationMs + delayMs + 120);

  return () => {
    finished = true;
    element.removeEventListener("transitionend", onTransitionEnd);
    window.clearTimeout(timerId);
  };
}
