"use client";

import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { observeRevealOnce } from "@/lib/revealObserver";

const REVEAL_ROOT_MARGIN = "0px 0px -4% 0px";

interface EditorialRevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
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

    if (
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const ctx = gsap.context(() => {}, ref);
    const unobserve = observeRevealOnce(el, {
      rootMargin: REVEAL_ROOT_MARGIN,
      onReveal: () => {
        ctx.add(() => {
          gsap.fromTo(
            el,
            { y, opacity: 0.16 },
            {
              y: 0,
              opacity: 1,
              duration: 0.46,
              delay,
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

    if (
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const items = Array.from(grid.children).filter(
      (node): node is HTMLElement => node instanceof HTMLElement,
    );
    if (items.length === 0) return;

    const ctx = gsap.context(() => {}, gridRef);
    const unobserveFns = items.map((item, index) =>
      observeRevealOnce(item, {
        rootMargin: REVEAL_ROOT_MARGIN,
        onReveal: () => {
          ctx.add(() => {
            gsap.fromTo(
              item,
              { y, opacity: 0.16 },
              {
                y: 0,
                opacity: 1,
                duration: 0.46,
                delay: (index % 2) * stagger,
                ease: "power3.out",
                overwrite: "auto",
                clearProps: "transform,opacity",
              },
            );
          });
        },
      }),
    );

    return () => {
      for (const unobserve of unobserveFns) unobserve();
      ctx.revert();
    };
  }, [stagger, y]);

  return (
    <div ref={gridRef} className={className}>
      {children}
    </div>
  );
}
