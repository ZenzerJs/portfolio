"use client";

import {
  useCallback,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import type Lenis from "lenis";
import {
  getLoadedScrollTrigger,
  loadLenis,
  shouldLoadDesktopMotion,
} from "@/lib/motionLoader";

import { subscribeDocumentLayout, scheduleDocumentLayoutMeasure, type DocumentLayoutSnapshot } from "@/lib/documentLayoutObserver";

declare global {
  interface Window {
    __lenis?: Lenis | null;
  }
}

export interface ScrollBusState {
  scroll: number;
  progress: number;
  velocity: number;
  heroProgress: number;
}

/**
 * Shared mutable scroll bus (zero React re-renders).
 * Synced on Lenis scroll ticks on desktop home and native scroll events elsewhere.
 */
export const scrollBus: ScrollBusState = {
  scroll: 0,
  progress: 0,
  velocity: 0,
  heroProgress: 0,
};

const IDLE_VELOCITY_THRESHOLD = 0.01;
const IDLE_SETTLE_FRAMES = 6;
const SCROLL_KEYS = new Set([
  "ArrowUp",
  "ArrowDown",
  "PageUp",
  "PageDown",
  "Home",
  "End",
  " ",
]);

let isSmoothScrollPaused = false;
let wakeActiveLoop: (() => void) | null = null;
let stopActiveLoop: (() => void) | null = null;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const span = Math.max(1, edge1 - edge0);
  const t = Math.max(0, Math.min(1, (x - edge0) / span));
  return t * t * (3 - 2 * t);
}

let cachedDocMax = 1;
let cachedHeroSpan = 320;
let hasHero = false;

function refreshLayoutMetrics(snapshot?: DocumentLayoutSnapshot) {
  if (typeof window === "undefined") return;
  const docHeight = snapshot?.docHeight ?? document.documentElement.scrollHeight;
  const viewportHeight = snapshot?.viewportHeight ?? window.innerHeight;
  cachedDocMax = Math.max(1, docHeight - viewportHeight);
  const heroEl = document.getElementById("top");
  hasHero = heroEl !== null;
  cachedHeroSpan = heroEl ? Math.max(320, heroEl.offsetHeight * 0.84) : 320;
}

const scrollBusListeners = new Set<() => void>();

export function subscribeScrollBus(listener: () => void): () => void {
  scrollBusListeners.add(listener);
  return () => {
    scrollBusListeners.delete(listener);
  };
}

function updateScrollBusMetrics(scrollY: number, velocity: number) {
  scrollBus.scroll = scrollY;
  scrollBus.progress = Math.max(0, Math.min(1, scrollY / cachedDocMax));
  scrollBus.velocity = velocity;

  if (!hasHero) {
    scrollBus.heroProgress = 1;
  } else {
    scrollBus.heroProgress = smoothstep(0, cachedHeroSpan, scrollY);
  }

  for (const listener of scrollBusListeners) {
    listener();
  }
}

export interface ScrollToTargetOptions {
  offset?: number;
  immediate?: boolean;
}

export function scrollToTarget(
  selectorOrY: string | number | HTMLElement,
  options?: ScrollToTargetOptions,
) {
  if (typeof window === "undefined") return;

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  const offset = options?.offset ?? 0;
  const immediate = Boolean(options?.immediate || reducedMotion);
  const lenis = window.__lenis;

  if (lenis && !reducedMotion) {
    lenis.scrollTo(selectorOrY, {
      offset,
      immediate,
      duration: immediate ? 0 : 1.05,
    });
    wakeActiveLoop?.();
    return;
  }

  if (typeof selectorOrY === "number") {
    window.scrollTo({
      top: selectorOrY + offset,
      behavior: immediate ? "auto" : "smooth",
    });
    return;
  }

  const target =
    typeof selectorOrY === "string"
      ? document.querySelector<HTMLElement>(selectorOrY)
      : selectorOrY;

  if (!target) return;

  if (offset !== 0) {
    const top = target.getBoundingClientRect().top + window.scrollY + offset;
    window.scrollTo({
      top,
      behavior: immediate ? "auto" : "smooth",
    });
  } else {
    target.scrollIntoView({
      behavior: immediate ? "auto" : "smooth",
      block: "start",
    });
  }
}

export function pauseSmoothScroll() {
  isSmoothScrollPaused = true;
  if (typeof window !== "undefined") {
    window.__lenis?.stop();
  }
  stopActiveLoop?.();
}

export function resumeSmoothScroll() {
  isSmoothScrollPaused = false;
  if (typeof window !== "undefined") {
    window.__lenis?.start();
  }
  wakeActiveLoop?.();
}

export function SmoothScrollProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const lenisRef = useRef<Lenis | null>(null);
  const pendingRouteRefreshRef = useRef(true);

  const destroyLenis = useCallback(() => {
    if (lenisRef.current) {
      lenisRef.current.destroy();
      lenisRef.current = null;
    }
    if (typeof window !== "undefined") {
      window.__lenis = null;
    }
  }, []);

  useEffect(() => {
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const coarseQuery = window.matchMedia("(pointer: coarse)");

    let cancelled = false;
    let setupVersion = 0;
    let usingNativeFallback = false;
    let hasWakeListeners = false;
    let lastNativeY = window.scrollY;
    let lastNativeTime = performance.now();
    let rafId = 0;
    let virtualTime = 0;
    let lastFrameTime = 0;
    let idleFrames = 0;

    const onNativeScroll = () => {
      const now = performance.now();
      const y = window.scrollY;
      const dt = Math.max(8, now - lastNativeTime);
      const rawVel = ((y - lastNativeY) / dt) * 16;
      lastNativeY = y;
      lastNativeTime = now;
      updateScrollBusMetrics(y, rawVel);
    };

    const attachNativeFallback = () => {
      if (usingNativeFallback) return;
      usingNativeFallback = true;
      lastNativeY = window.scrollY;
      lastNativeTime = performance.now();
      window.addEventListener("scroll", onNativeScroll, { passive: true });
    };

    const detachNativeFallback = () => {
      if (!usingNativeFallback) return;
      window.removeEventListener("scroll", onNativeScroll);
      usingNativeFallback = false;
    };

    const stopLoop = () => {
      if (rafId !== 0) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      lastFrameTime = 0;
      idleFrames = 0;
    };

    const tick = (now: number) => {
      rafId = 0;
      const lenis = lenisRef.current;
      if (!lenis || lenis.isStopped) {
        lastFrameTime = 0;
        idleFrames = 0;
        return;
      }

      const dt =
        lastFrameTime === 0
          ? 16.67
          : Math.min(50, Math.max(1, now - lastFrameTime));
      lastFrameTime = now;
      virtualTime += dt;

      lenis.raf(virtualTime);
      scrollBus.velocity *= 0.9;

      const isActive =
        (lenis.isScrolling === "smooth" && Number.isFinite(lenis.limit)) ||
        (Number.isFinite(lenis.velocity) &&
          Math.abs(lenis.velocity) >= IDLE_VELOCITY_THRESHOLD) ||
        Math.abs(scrollBus.velocity) >= IDLE_VELOCITY_THRESHOLD;

      if (isActive) {
        idleFrames = 0;
        rafId = requestAnimationFrame(tick);
      } else {
        idleFrames += 1;
        if (idleFrames < IDLE_SETTLE_FRAMES) {
          rafId = requestAnimationFrame(tick);
        } else {
          scrollBus.velocity = 0;
          lastFrameTime = 0;
          idleFrames = 0;
        }
      }
    };

    const wakeLoop = () => {
      const lenis = lenisRef.current;
      if (!lenis || lenis.isStopped) return;
      idleFrames = 0;
      if (rafId === 0) {
        lastFrameTime = 0;
        rafId = requestAnimationFrame(tick);
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (SCROLL_KEYS.has(event.key)) {
        wakeLoop();
      }
    };

    const attachWakeListeners = () => {
      if (hasWakeListeners) return;
      hasWakeListeners = true;
      window.addEventListener("wheel", wakeLoop, { passive: true });
      window.addEventListener("keydown", onKeyDown, { passive: true });
      window.addEventListener("scroll", wakeLoop, { passive: true });
    };

    const detachWakeListeners = () => {
      if (!hasWakeListeners) return;
      window.removeEventListener("wheel", wakeLoop);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", wakeLoop);
      hasWakeListeners = false;
    };

    const teardown = () => {
      stopLoop();
      detachWakeListeners();
      detachNativeFallback();
      if (wakeActiveLoop === wakeLoop) {
        wakeActiveLoop = null;
      }
      if (stopActiveLoop === stopLoop) {
        stopActiveLoop = null;
      }
      destroyLenis();
    };

    const setup = () => {
      const version = ++setupVersion;
      teardown();
      scheduleDocumentLayoutMeasure();

      // Native passive scroll tracking works immediately with zero external libraries.
      attachNativeFallback();

      if (!isHome || !shouldLoadDesktopMotion()) {
        return;
      }

      void loadLenis().then((LenisCtor) => {
        if (cancelled || version !== setupVersion || !LenisCtor) {
          return;
        }

        detachNativeFallback();

        const lenis = new LenisCtor({
          lerp: 0.09,
          smoothWheel: true,
          autoRaf: false,
        });

        lenisRef.current = lenis;
        window.__lenis = lenis;

        if (isSmoothScrollPaused) {
          lenis.stop();
        }

        lenis.on("scroll", (instance: Lenis) => {
          updateScrollBusMetrics(instance.scroll, instance.velocity);
          getLoadedScrollTrigger()?.update();
        });
        lenis.on("virtual-scroll", wakeLoop);

        wakeActiveLoop = wakeLoop;
        stopActiveLoop = stopLoop;
        attachWakeListeners();
      });
    };

    const unsubscribeLayout = subscribeDocumentLayout((snapshot) => {
      refreshLayoutMetrics(snapshot);
      const isRouteRefresh = pendingRouteRefreshRef.current;
      const currentY = lenisRef.current?.scroll ?? snapshot.scrollY;
      updateScrollBusMetrics(currentY, isRouteRefresh ? 0 : scrollBus.velocity);
      if (isRouteRefresh) {
        pendingRouteRefreshRef.current = false;
        lenisRef.current?.resize();
        getLoadedScrollTrigger()?.refresh();
      }
    });

    setup();

    const handleChange = () => {
      pendingRouteRefreshRef.current = true;
      setup();
    };

    motionQuery.addEventListener("change", handleChange);
    coarseQuery.addEventListener("change", handleChange);

    return () => {
      cancelled = true;
      setupVersion += 1;
      unsubscribeLayout();
      motionQuery.removeEventListener("change", handleChange);
      coarseQuery.removeEventListener("change", handleChange);
      teardown();
    };
  }, [destroyLenis, isHome]);

  useEffect(() => {
    pendingRouteRefreshRef.current = true;
    scheduleDocumentLayoutMeasure();
  }, [pathname]);

  return <>{children}</>;
}
