import type LenisType from "lenis";

let lenisPromise: Promise<typeof LenisType | null> | null = null;

/**
 * Returns true only on browser sessions that allow motion and use a fine pointer
 * (desktop). Returns false for SSR, reduced-motion, and touch/coarse-pointer devices.
 */
export function shouldLoadDesktopMotion(): boolean {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return false;
  }
  if (window.matchMedia("(pointer: coarse)").matches) {
    return false;
  }
  return true;
}

/**
 * Dynamically loads Lenis on desktop fine-pointer sessions.
 * Returns null without triggering any chunk fetch on reduced-motion or coarse-pointer devices.
 */
export function loadLenis(): Promise<typeof LenisType | null> {
  if (!shouldLoadDesktopMotion()) {
    return Promise.resolve(null);
  }

  if (!lenisPromise) {
    lenisPromise = import("lenis")
      .then((mod) => mod.default)
      .catch(() => {
        lenisPromise = null;
        return null;
      });
  }

  return lenisPromise.then((ctor) => (shouldLoadDesktopMotion() ? ctor : null));
}
