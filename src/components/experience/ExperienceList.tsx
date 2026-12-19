"use client";

import { useEffect, useRef } from "react";
import type { Experience } from "@/data/portfolio";
import { ExperienceCard } from "@/components/experience/ExperienceCard";
import { loadGsapMotion, type GsapContext } from "@/lib/motionLoader";
import {
  observeOneShotReveal,
  scheduleRevealCleanup,
} from "@/lib/revealObserver";

type ExperienceListProps = {
  experiences: Experience[];
};

function clearRowRevealStyles(el: HTMLElement) {
  el.removeAttribute("data-reveal");
  el.style.removeProperty("--reveal-y");
  el.style.removeProperty("--reveal-duration");
  el.style.removeProperty("--reveal-delay");
}

export function ExperienceList({ experiences }: ExperienceListProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const spineRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const containerEl = containerRef.current;
    const spineEl = spineRef.current;
    if (!containerEl || !spineEl) return;

    const nodes = Array.from(
      containerEl.querySelectorAll<HTMLElement>("[data-timeline-node]"),
    );
    const rows = Array.from(
      containerEl.querySelectorAll<HTMLElement>("[data-timeline-row]"),
    );

    // Lightweight CSS one-shot reveals for rows (works on touch devices too, skips reduced motion).
    const rowCleanups: Array<() => void> = [];
    const rowDurationMs = 600;

    rows.forEach((row) => {
      let cancelCleanup: (() => void) | null = null;
      const unobserve = observeOneShotReveal(
        row,
        (immediate) => {
          if (immediate) {
            clearRowRevealStyles(row);
            return;
          }
          row.dataset.reveal = "visible";
          cancelCleanup = scheduleRevealCleanup(row, rowDurationMs, 0, () => {
            clearRowRevealStyles(row);
          });
        },
        { viewportRatio: 0.96, rootMargin: "0px 0px -5% 0px" },
      );

      if (!unobserve) return;

      row.style.setProperty("--reveal-y", "18px");
      row.style.setProperty("--reveal-duration", `${rowDurationMs}ms`);
      row.style.setProperty("--reveal-delay", "0ms");
      row.dataset.reveal = "hidden";

      rowCleanups.push(() => {
        unobserve();
        cancelCleanup?.();
        clearRowRevealStyles(row);
      });
    });

    // Desktop-only scrubbed timeline spine and node illumination.
    // On reduced-motion and coarse-pointer devices, spineEl stays in its default CSS scaleY(1) state.
    let cancelled = false;
    let ctx: GsapContext | null = null;

    void loadGsapMotion().then((mod) => {
      if (cancelled || !mod) return;
      const { gsap, ScrollTrigger } = mod;

      ctx = gsap.context(() => {
        gsap.fromTo(
          spineEl,
          { scaleY: 0.06 },
          {
            scaleY: 1,
            ease: "none",
            scrollTrigger: {
              trigger: containerEl,
              start: "top 75%",
              end: "bottom 70%",
              scrub: 0.6,
              invalidateOnRefresh: true,
            },
          },
        );

        nodes.forEach((node) => {
          ScrollTrigger.create({
            trigger: node,
            start: "top 72%",
            onEnter: () => {
              node.dataset.active = "true";
            },
            onLeaveBack: () => {
              node.dataset.active = "false";
            },
          });
        });
      }, containerRef);
    });

    return () => {
      cancelled = true;
      ctx?.revert();
      for (const cleanup of rowCleanups) cleanup();
    };
  }, []);

  return (
    <div ref={containerRef} className="relative pl-7 sm:pl-9">
      {/* Dedicated vertical timeline margin track outside card boundaries */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-7 bottom-7 left-2 w-px bg-border"
      />
      <div
        ref={spineRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-7 bottom-7 left-2 w-px origin-top bg-gradient-to-b from-accent via-accent to-violet will-change-transform"
        style={{ transform: "scaleY(1)" }}
      />

      <div className="divide-y divide-border border-y border-border">
        {experiences.map((experience, index) => (
          <div
            key={`${experience.period}-${experience.company}`}
            data-timeline-row
            className="relative"
          >
            <span
              data-timeline-node
              data-active={index === 0 ? "true" : "false"}
              aria-hidden="true"
              className="timeline-node-marker pointer-events-none absolute top-8 -left-[25px] h-2.5 w-2.5 rounded-full border border-border-hover bg-background transition-colors duration-300 sm:-left-[33px]"
            />
            <ExperienceCard {...experience} />
          </div>
        ))}
      </div>
    </div>
  );
}
