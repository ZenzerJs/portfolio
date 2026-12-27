"use client";

import { useCallback, useEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import type Lenis from "lenis";
import { loadLenis, shouldLoadDesktopMotion } from "@/lib/motionLoader";

declare global {
  interface Window {
    __lenis?: Lenis | null;
  }
}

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
    let hasWakeListeners = false;
    let rafId = 0;
    let virtualTime = 0;
    let lastFrameTime = 0;
    let idleFrames = 0;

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

      const isActive =
        (lenis.isScrolling === "smooth" && Number.isFinite(lenis.limit)) ||
        (Number.isFinite(lenis.velocity) &&
          Math.abs(lenis.velocity) >= IDLE_VELOCITY_THRESHOLD);

      if (isActive) {
        idleFrames = 0;
        rafId = requestAnimationFrame(tick);
      } else {
        idleFrames += 1;
        if (idleFrames < IDLE_SETTLE_FRAMES) {
          rafId = requestAnimationFrame(tick);
        } else {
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

      if (!isHome || !shouldLoadDesktopMotion()) {
        return;
      }

      void loadLenis().then((LenisCtor) => {
        if (cancelled || version !== setupVersion || !LenisCtor) {
          return;
        }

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

        lenis.on("virtual-scroll", wakeLoop);

        wakeActiveLoop = wakeLoop;
        stopActiveLoop = stopLoop;
        attachWakeListeners();
      });
    };

    setup();

    motionQuery.addEventListener("change", setup);
    coarseQuery.addEventListener("change", setup);

    return () => {
      cancelled = true;
      setupVersion += 1;
      motionQuery.removeEventListener("change", setup);
      coarseQuery.removeEventListener("change", setup);
      teardown();
    };
  }, [destroyLenis, isHome]);

  return <>{children}</>;
}
