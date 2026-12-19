"use client";

import { useEffect, useRef } from "react";
import {
  observeOneShotReveal,
  scheduleRevealCleanup,
} from "@/lib/revealObserver";

type SectionHeaderProps = {
  as?: "h1" | "h2";
  title: string;
  subtitle?: string;
};

function clearHeaderStyles(
  lineEl: HTMLElement,
  subEl: HTMLElement | null,
  ruleEl: HTMLElement,
) {
  lineEl.removeAttribute("data-reveal-line");
  lineEl.style.removeProperty("--reveal-duration");
  lineEl.style.removeProperty("--reveal-delay");

  if (subEl) {
    subEl.removeAttribute("data-reveal");
    subEl.style.removeProperty("--reveal-y");
    subEl.style.removeProperty("--reveal-opacity");
    subEl.style.removeProperty("--reveal-duration");
    subEl.style.removeProperty("--reveal-delay");
  }

  ruleEl.removeAttribute("data-reveal-rule");
  ruleEl.style.removeProperty("--reveal-duration");
  ruleEl.style.removeProperty("--reveal-delay");
}

export function SectionHeader({
  as = "h2",
  title,
  subtitle,
}: SectionHeaderProps) {
  const headerRef = useRef<HTMLElement | null>(null);
  const lineRef = useRef<HTMLSpanElement | null>(null);
  const subRef = useRef<HTMLParagraphElement | null>(null);
  const ruleRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (as === "h1") return;

    const headerEl = headerRef.current;
    const lineEl = lineRef.current;
    const subEl = subRef.current;
    const ruleEl = ruleRef.current;
    if (!headerEl || !lineEl || !ruleEl) return;

    const cancelCleanups: Array<() => void> = [];

    const unobserve = observeOneShotReveal(
      headerEl,
      (immediate) => {
        if (immediate) {
          clearHeaderStyles(lineEl, subEl, ruleEl);
          return;
        }
        lineEl.dataset.revealLine = "visible";
        cancelCleanups.push(
          scheduleRevealCleanup(lineEl, 650, 0, () => {
            lineEl.removeAttribute("data-reveal-line");
            lineEl.style.removeProperty("--reveal-duration");
            lineEl.style.removeProperty("--reveal-delay");
          }),
        );

        if (subEl) {
          subEl.dataset.reveal = "visible";
          cancelCleanups.push(
            scheduleRevealCleanup(subEl, 550, 80, () => {
              subEl.removeAttribute("data-reveal");
              subEl.style.removeProperty("--reveal-y");
              subEl.style.removeProperty("--reveal-opacity");
              subEl.style.removeProperty("--reveal-duration");
              subEl.style.removeProperty("--reveal-delay");
            }),
          );
        }

        ruleEl.dataset.revealRule = "visible";
        cancelCleanups.push(
          scheduleRevealCleanup(ruleEl, 720, 100, () => {
            ruleEl.removeAttribute("data-reveal-rule");
            ruleEl.style.removeProperty("--reveal-duration");
            ruleEl.style.removeProperty("--reveal-delay");
          }),
        );
      },
      { viewportRatio: 0.94, rootMargin: "0px 0px -8% 0px" },
    );

    if (!unobserve) return;

    lineEl.style.setProperty("--reveal-duration", "650ms");
    lineEl.style.setProperty("--reveal-delay", "0ms");
    lineEl.dataset.revealLine = "hidden";

    if (subEl) {
      subEl.style.setProperty("--reveal-y", "12px");
      subEl.style.setProperty("--reveal-opacity", "0.2");
      subEl.style.setProperty("--reveal-duration", "550ms");
      subEl.style.setProperty("--reveal-delay", "80ms");
      subEl.dataset.reveal = "hidden";
    }

    ruleEl.style.setProperty("--reveal-duration", "720ms");
    ruleEl.style.setProperty("--reveal-delay", "100ms");
    ruleEl.dataset.revealRule = "hidden";

    return () => {
      unobserve();
      for (const cancel of cancelCleanups) cancel();
      clearHeaderStyles(lineEl, subEl, ruleEl);
    };
  }, [as]);

  const Heading = as;

  return (
    <header ref={headerRef} className="mb-8 sm:mb-10">
      <Heading
        className={
          as === "h1"
            ? "text-[clamp(2.25rem,4.5vw,3.5rem)] font-semibold leading-[1.08] tracking-[-0.025em] text-foreground"
            : "text-[clamp(1.75rem,3vw,2.25rem)] font-semibold leading-[1.15] tracking-[-0.02em] text-foreground"
        }
      >
        <span className="inline-block overflow-hidden align-bottom">
          <span ref={lineRef} className="inline-block">
            {title}
          </span>
        </span>
      </Heading>
      {subtitle ? (
        <p
          ref={subRef}
          className="mt-3 max-w-[62ch] text-base leading-relaxed text-muted"
        >
          {subtitle}
        </p>
      ) : null}
      <div
        ref={ruleRef}
        aria-hidden="true"
        className="mt-5 h-px w-full origin-left bg-gradient-to-r from-accent/55 via-violet/35 to-transparent"
      />
    </header>
  );
}
