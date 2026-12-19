"use client";

import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { observeRevealOnce } from "@/lib/revealObserver";

const SKILL_CHIPS_ROOT_MARGIN = "0px 0px -8% 0px";

interface SkillChipsMotionProps {
  children: ReactNode;
}

export function SkillChipsMotion({ children }: SkillChipsMotionProps) {
  const gridRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const gridEl = gridRef.current;
    if (!gridEl) return;

    if (
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const columns = Array.from(
      gridEl.querySelectorAll<HTMLElement>("[data-skill-column]"),
    );
    const rules = Array.from(
      gridEl.querySelectorAll<HTMLElement>("[data-skill-rule]"),
    );

    const ctx = gsap.context(() => {}, gridRef);
    const unobserve = observeRevealOnce(gridEl, {
      rootMargin: SKILL_CHIPS_ROOT_MARGIN,
      onReveal: () => {
        ctx.add(() => {
          gsap.fromTo(
            rules,
            { scaleX: 0 },
            {
              scaleX: 1,
              duration: 0.65,
              stagger: 0.09,
              ease: "power3.out",
              overwrite: "auto",
              clearProps: "transform",
            },
          );
          gsap.fromTo(
            columns,
            { y: 20, opacity: 0.16 },
            {
              y: 0,
              opacity: 1,
              duration: 0.6,
              stagger: 0.09,
              ease: "power3.out",
              overwrite: "auto",
              clearProps: "transform,opacity",
            },
          );
        });
      },
    });

    return () => {
      unobserve();
      ctx.revert();
    };
  }, []);

  return (
    <div ref={gridRef} className="grid grid-cols-1 gap-5 md:grid-cols-2">
      {children}
    </div>
  );
}
