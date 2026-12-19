import type gsap from "gsap";
import type { ScrollTrigger as ScrollTriggerType } from "gsap/ScrollTrigger";
import type LenisType from "lenis";

export type GsapContext = gsap.Context;
export type GsapQuickToFunc = gsap.QuickToFunc;
export type GsapTimeline = gsap.core.Timeline;

export interface GsapMotionBundle {
  gsap: typeof gsap;
  ScrollTrigger: typeof ScrollTriggerType;
}

let gsapMotionPromise: Promise<GsapMotionBundle | null> | null = null;
let loadedScrollTrigger: typeof ScrollTriggerType | null = null;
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
 * Dynamically loads GSAP and ScrollTrigger on desktop fine-pointer sessions.
 * Returns null without triggering any chunk fetch on reduced-motion or coarse-pointer devices.
 */
export function loadGsapMotion(): Promise<GsapMotionBundle | null> {
  if (!shouldLoadDesktopMotion()) {
    return Promise.resolve(null);
  }

  if (!gsapMotionPromise) {
    gsapMotionPromise = Promise.all([
      import("gsap"),
      import("gsap/ScrollTrigger"),
    ]).then(([gsapModule, scrollTriggerModule]) => {
      const gsap = gsapModule.default;
      const { ScrollTrigger } = scrollTriggerModule;
      gsap.registerPlugin(ScrollTrigger);
      loadedScrollTrigger = ScrollTrigger;
      return { gsap, ScrollTrigger };
    }).catch(() => {
      gsapMotionPromise = null;
      return null;
    });
  }

  return gsapMotionPromise.then((bundle) => shouldLoadDesktopMotion() ? bundle : null);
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
    lenisPromise = import("lenis").then((mod) => mod.default).catch(() => {
      lenisPromise = null;
      return null;
    });
  }

  return lenisPromise.then((ctor) => shouldLoadDesktopMotion() ? ctor : null);
}

/**
 * Synchronous accessor for ScrollTrigger if it has already been loaded.
 * Never triggers a dynamic import.
 */
export function getLoadedScrollTrigger(): typeof ScrollTriggerType | null {
  return loadedScrollTrigger;
}
