import {
  pauseSmoothScroll,
  resumeSmoothScroll,
} from "@/components/boreal/SmoothScrollProvider";

const activeLocks = new Set<symbol>();
let savedBodyOverflow: string | null = null;

function restoreBodyScroll() {
  if (typeof document !== "undefined" && savedBodyOverflow !== null) {
    document.body.style.overflow = savedBodyOverflow;
  }
  savedBodyOverflow = null;
  resumeSmoothScroll();
}

/**
 * Acquires a reference-counted scroll lock for modal overlays (e.g. mobile
 * drawer, command palette). Returns an idempotent release callback.
 *
 * Nested acquisitions preserve the original `document.body.style.overflow`
 * value and only restore overflow + resume smooth scrolling once the last
 * active lock is released.
 */
export function acquireScrollLock(): () => void {
  const token = Symbol("scroll-lock");
  const wasUnlocked = activeLocks.size === 0;
  activeLocks.add(token);

  if (wasUnlocked) {
    if (typeof document !== "undefined") {
      savedBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }
    pauseSmoothScroll();
  }

  let released = false;
  return () => {
    if (released) return;
    released = true;

    if (!activeLocks.delete(token)) {
      return;
    }

    if (activeLocks.size === 0) {
      restoreBodyScroll();
    }
  };
}

/**
 * Returns true while at least one overlay scroll lock is active.
 */
export function isScrollLocked(): boolean {
  return activeLocks.size > 0;
}
