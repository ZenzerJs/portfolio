"use client";

import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

interface SkillChipsMotionProps {
  children: ReactNode;
}

export function SkillChipsMotion({ children }: SkillChipsMotionProps) {
  const gridRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const gridEl = gridRef.current;
    if (!gridEl) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    if (gridEl.getBoundingClientRect().top < window.innerHeight * 0.96) {
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    const columns = Array.from(
      gridEl.querySelectorAll<HTMLElement>("[data-skill-column]"),
    );
    const rules = Array.from(
      gridEl.querySelectorAll<HTMLElement>("[data-skill-rule]"),
    );

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: gridEl,
        start: "top 92%",
        once: true,
        onEnter: () => {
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
        },
        onLeave: () => {
          gsap.set(rules, { scaleX: 1, clearProps: "transform" });
          gsap.set(columns, {
            y: 0,
            opacity: 1,
            clearProps: "transform,opacity",
          });
        },
      });
    }, gridRef);

    return () => {
      ctx.revert();
    };
  }, []);

  return (
    <div ref={gridRef} className="grid grid-cols-1 gap-5 md:grid-cols-2">
      {children}
    </div>
  );
}
