"use client";

export interface RevealOnceOptions {
  rootMargin: string;
  onReveal: () => void;
}

interface TargetRecord {
  onReveal: () => void;
  seenInitial: boolean;
}

interface ObserverPoolEntry {
  observer: IntersectionObserver;
  targets: Map<Element, TargetRecord>;
}

const observerPool = new Map<string, ObserverPoolEntry>();

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function unobserveTarget(
  rootMargin: string,
  poolEntry: ObserverPoolEntry,
  element: Element,
) {
  poolEntry.targets.delete(element);
  poolEntry.observer.unobserve(element);

  if (poolEntry.targets.size === 0) {
    poolEntry.observer.disconnect();
    if (observerPool.get(rootMargin) === poolEntry) {
      observerPool.delete(rootMargin);
    }
  }
}

function getOrCreatePoolEntry(rootMargin: string): ObserverPoolEntry {
  const existing = observerPool.get(rootMargin);
  if (existing) return existing;

  const targets = new Map<Element, TargetRecord>();

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const record = targets.get(entry.target);
        if (!record) continue;

        const rootTop = entry.rootBounds?.top ?? 0;
        const rootBottom = entry.rootBounds?.bottom ?? window.innerHeight;
        const hasMeasuredRect = entry.boundingClientRect.height > 0;

        if (!record.seenInitial) {
          record.seenInitial = true;
          const alreadyInOrAbove =
            entry.isIntersecting ||
            (hasMeasuredRect && entry.boundingClientRect.top < rootBottom);

          if (alreadyInOrAbove) {
            unobserveTarget(rootMargin, poolEntry, entry.target);
          }
          continue;
        }

        if (entry.isIntersecting) {
          unobserveTarget(rootMargin, poolEntry, entry.target);
          record.onReveal();
          continue;
        }

        if (hasMeasuredRect && entry.boundingClientRect.bottom <= rootTop) {
          unobserveTarget(rootMargin, poolEntry, entry.target);
        }
      }
    },
    {
      root: null,
      rootMargin,
      threshold: 0,
    },
  );

  const poolEntry: ObserverPoolEntry = { observer, targets };
  observerPool.set(rootMargin, poolEntry);
  return poolEntry;
}

/**
 * Observes an element for a one-shot viewport entrance using a shared
 * IntersectionObserver pooled by `rootMargin`.
 *
 * Elements already within or above the viewport on initial observation stay
 * cleanly at rest without hiding or animating.
 */
export function observeRevealOnce(
  element: Element,
  { rootMargin, onReveal }: RevealOnceOptions,
): () => void {
  if (
    typeof window === "undefined" ||
    typeof IntersectionObserver === "undefined" ||
    prefersReducedMotion()
  ) {
    return () => {};
  }

  const poolEntry = getOrCreatePoolEntry(rootMargin);
  poolEntry.targets.set(element, { onReveal, seenInitial: false });
  poolEntry.observer.observe(element);

  return () => {
    if (poolEntry.targets.has(element)) {
      unobserveTarget(rootMargin, poolEntry, element);
    }
  };
}

export function observeOneShotReveal(element: Element, onReveal: () => void, options: { rootMargin: string }) {
  if (typeof window === "undefined" || typeof IntersectionObserver === "undefined" || prefersReducedMotion()) return null;
  return observeRevealOnce(element, { ...options, onReveal });
}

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
    element.removeEventListener("animationend", onAnimationEnd);
    window.clearTimeout(timerId);
    onDone();
  };

  const onAnimationEnd = (event: AnimationEvent) => {
    if (event.target === element) {
      finish();
    }
  };

  element.addEventListener("animationend", onAnimationEnd);
  const timerId = window.setTimeout(finish, durationMs + delayMs + 120);

  return () => {
    finished = true;
    element.removeEventListener("animationend", onAnimationEnd);
    window.clearTimeout(timerId);
  };
}
