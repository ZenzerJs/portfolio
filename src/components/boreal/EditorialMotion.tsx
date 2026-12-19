"use client";

import { useEffect, useRef, type ReactNode } from "react";
import {
  observeOneShotReveal,
  scheduleRevealCleanup,
} from "@/lib/revealObserver";

interface EditorialRevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}

function clearRevealStyles(el: HTMLElement) {
  el.removeAttribute("data-reveal");
  el.style.removeProperty("--reveal-y");
  el.style.removeProperty("--reveal-duration");
  el.style.removeProperty("--reveal-delay");
}

export function EditorialReveal({
  children,
  className = "",
  delay = 0,
  y = 16,
}: EditorialRevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let cancelCleanup: (() => void) | null = null;
    const durationMs = 460;
    const delayMs = Math.round(delay * 1000);

    const unobserve = observeOneShotReveal(
      el,
      (immediate) => {
        if (immediate) {
          clearRevealStyles(el);
          return;
        }
        el.dataset.reveal = "visible";
        cancelCleanup = scheduleRevealCleanup(el, durationMs, delayMs, () => {
          clearRevealStyles(el);
        });
      },
      { viewportRatio: 0.96, rootMargin: "0px 0px -4% 0px" },
    );

    if (!unobserve) {
      return;
    }

    el.style.setProperty("--reveal-y", `${y}px`);
    el.style.setProperty("--reveal-duration", `${durationMs}ms`);
    el.style.setProperty("--reveal-delay", `${delayMs}ms`);
    el.dataset.reveal = "hidden";

    return () => {
      unobserve();
      cancelCleanup?.();
      clearRevealStyles(el);
    };
  }, [delay, y]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

interface StaggerGridProps {
  children: ReactNode;
  className?: string;
  stagger?: number;
  y?: number;
}

export function StaggerGrid({
  children,
  className = "",
  stagger = 0.045,
  y = 16,
}: StaggerGridProps) {
  const gridRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;

    const items = Array.from(grid.children).filter(
      (node): node is HTMLElement => node instanceof HTMLElement,
    );
    if (items.length === 0) return;

    const cleanups: Array<() => void> = [];
    const durationMs = 460;

    items.forEach((item, index) => {
      const delayMs = Math.round((index % 2) * stagger * 1000);
      let cancelCleanup: (() => void) | null = null;

      const unobserve = observeOneShotReveal(
        item,
        (immediate) => {
          if (immediate) {
            clearRevealStyles(item);
            return;
          }
          item.dataset.reveal = "visible";
          cancelCleanup = scheduleRevealCleanup(
            item,
            durationMs,
            delayMs,
            () => {
              clearRevealStyles(item);
            },
          );
        },
        { viewportRatio: 0.96, rootMargin: "0px 0px -4% 0px" },
      );

      if (!unobserve) return;

      item.style.setProperty("--reveal-y", `${y}px`);
      item.style.setProperty("--reveal-duration", `${durationMs}ms`);
      item.style.setProperty("--reveal-delay", `${delayMs}ms`);
      item.dataset.reveal = "hidden";

      cleanups.push(() => {
        unobserve();
        cancelCleanup?.();
        clearRevealStyles(item);
      });
    });

    return () => {
      for (const fn of cleanups) fn();
    };
  }, [stagger, y]);

  return (
    <div ref={gridRef} className={className}>
      {children}
    </div>
  );
}
