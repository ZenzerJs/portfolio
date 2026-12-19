"use client";

import { useEffect, useRef, type ReactNode } from "react";
import {
  observeOneShotReveal,
  scheduleRevealCleanup,
} from "@/lib/revealObserver";

interface SkillChipsMotionProps {
  children: ReactNode;
}

function clearColumnStyles(el: HTMLElement) {
  el.removeAttribute("data-reveal");
  el.style.removeProperty("--reveal-y");
  el.style.removeProperty("--reveal-duration");
  el.style.removeProperty("--reveal-delay");
}

function clearRuleStyles(el: HTMLElement) {
  el.removeAttribute("data-reveal-rule");
  el.style.removeProperty("--reveal-duration");
  el.style.removeProperty("--reveal-delay");
}

export function SkillChipsMotion({ children }: SkillChipsMotionProps) {
  const gridRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const gridEl = gridRef.current;
    if (!gridEl) return;

    const columns = Array.from(
      gridEl.querySelectorAll<HTMLElement>("[data-skill-column]"),
    );
    const rules = Array.from(
      gridEl.querySelectorAll<HTMLElement>("[data-skill-rule]"),
    );

    const cancelCleanups: Array<() => void> = [];
    const ruleDurationMs = 650;
    const colDurationMs = 600;
    const staggerMs = 90;

    const clearAll = () => {
      for (const rule of rules) clearRuleStyles(rule);
      for (const column of columns) clearColumnStyles(column);
    };

    const unobserve = observeOneShotReveal(
      gridEl,
      (immediate) => {
        if (immediate) {
          clearAll();
          return;
        }
        rules.forEach((rule, index) => {
          rule.dataset.revealRule = "visible";
          cancelCleanups.push(
            scheduleRevealCleanup(
              rule,
              ruleDurationMs,
              index * staggerMs,
              () => clearRuleStyles(rule),
            ),
          );
        });
        columns.forEach((column, index) => {
          column.dataset.reveal = "visible";
          cancelCleanups.push(
            scheduleRevealCleanup(
              column,
              colDurationMs,
              index * staggerMs,
              () => clearColumnStyles(column),
            ),
          );
        });
      },
      { viewportRatio: 0.96, rootMargin: "0px 0px -8% 0px" },
    );

    if (!unobserve) return;

    rules.forEach((rule, index) => {
      rule.style.setProperty("--reveal-duration", `${ruleDurationMs}ms`);
      rule.style.setProperty("--reveal-delay", `${index * staggerMs}ms`);
      rule.dataset.revealRule = "hidden";
    });

    columns.forEach((column, index) => {
      column.style.setProperty("--reveal-y", "20px");
      column.style.setProperty("--reveal-duration", `${colDurationMs}ms`);
      column.style.setProperty("--reveal-delay", `${index * staggerMs}ms`);
      column.dataset.reveal = "hidden";
    });

    return () => {
      unobserve();
      for (const cancel of cancelCleanups) cancel();
      clearAll();
    };
  }, []);

  return (
    <div ref={gridRef} className="grid grid-cols-1 gap-5 md:grid-cols-2">
      {children}
    </div>
  );
}
