"use client";
import { useEffect, useRef } from "react";
import { ArrowDown, ArrowUpRight, Flame, Pause, Play } from "lucide-react";
import {
  useBorealAtmosphereActions,
  useBorealAtmosphereState,
} from "@/components/boreal/BorealAtmosphereContext";
import {
  ARCHIVE_RETURN_KEY,
  useDemoMemory,
} from "@/components/winter/DemoSession";
import { Navigation } from "@/components/winter/Navigation";
import { links } from "@/data/portfolio";
import { navigateToSection } from "@/lib/sectionNavigation";

function scheduleAfterFirstPaint(run: () => void): () => void {
  let innerRaf = 0;
  let idleId = 0;
  let timeoutId = 0;
  const outerRaf = requestAnimationFrame(() => {
    innerRaf = requestAnimationFrame(() => {
      if (typeof window.requestIdleCallback === "function") {
        idleId = window.requestIdleCallback(run, { timeout: 220 });
      } else {
        timeoutId = window.setTimeout(run, 0);
      }
    });
  });
  return () => {
    cancelAnimationFrame(outerRaf);
    cancelAnimationFrame(innerRaf);
    if (idleId && typeof window.cancelIdleCallback === "function") {
      window.cancelIdleCallback(idleId);
    }
    if (timeoutId) window.clearTimeout(timeoutId);
  };
}

export function Hero() {
  const headerRef = useRef<HTMLElement>(null);
  const stage = useRef<HTMLCanvasElement>(null);
  const memory = useDemoMemory();
  const actions = useBorealAtmosphereActions();
  const { motionPaused, osReducedMotion, stoked, snow, aurora } =
    useBorealAtmosphereState();

  // Arriving on the homepage starts a fresh browsing context outside the archive filter.
  useEffect(() => {
    memory?.delete(ARCHIVE_RETURN_KEY);
  }, [memory]);

  // A manual pause freezes an existing scene. Keep the same initialization
  // alive through a quick pause/resume while shaders are still compiling.
  useEffect(() => {
    const canvas = stage.current;
    const header = headerRef.current;
    if (
      !canvas ||
      !header ||
      osReducedMotion ||
      !window.WebGL2RenderingContext ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      (navigator as Navigator & { connection?: { saveData?: boolean } })
        .connection?.saveData
    )
      return;

    let cancelled = false;
    let started = false;
    let release: (() => void) | undefined;
    let observer: IntersectionObserver | undefined;

    const boot = () => {
      if (
        cancelled ||
        started ||
        actions.motionPausedRef.current ||
        document.hidden
      )
        return;
      const rect = header.getBoundingClientRect();
      if (rect.bottom <= 0 || rect.top >= window.innerHeight) return;
      started = true;
      observer?.disconnect();
      unsubscribe();
      document.removeEventListener("visibilitychange", boot);
      const gl = canvas.getContext("webgl2", {
        alpha: true,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: "low-power",
      });
      if (!gl) return;
      import("@/components/winter/scene")
        .then(async ({ createWinterScene }) => {
          if (cancelled) return;
          release = await createWinterScene(canvas, actions, gl);
          if (cancelled) release();
        })
        .catch(() => {
          if (!cancelled) canvas.style.opacity = "0";
        });
    };

    // Wait for the browser to restore the scroll position on deep links.
    let unsubscribe = () => {};
    const cancelPaintWait = scheduleAfterFirstPaint(() => {
      if (cancelled) return;
      unsubscribe = actions.subscribeAtmosphereChange(boot);
      document.addEventListener("visibilitychange", boot);
      observer = new IntersectionObserver(boot);
      observer.observe(header);
      boot();
    });
    return () => {
      cancelled = true;
      cancelPaintWait();
      observer?.disconnect();
      unsubscribe();
      document.removeEventListener("visibilitychange", boot);
      release?.();
      canvas.style.opacity = "0";
    };
  }, [actions, osReducedMotion]);

  return (
    <header
      ref={headerRef}
      className="winter"
      id="top"
      aria-labelledby="hero-heading"
      data-aurora={aurora}
      data-paused={motionPaused}
      data-snow={snow}
    >
      <div className="still-sky" aria-hidden="true" />
      <div className="still-land" aria-hidden="true" />
      <div className="still-snow" aria-hidden="true" />
      <canvas aria-hidden="true" ref={stage} />
      <Navigation home />
      <div className="winter-intro">
        <div className="eyebrow">
          Software developer &nbsp; / &nbsp; CS co-op at WLU
        </div>
        <h1 id="hero-heading">
          Jayden <i>Saha</i>
        </h1>
        <p>
          I build tools, then try to break
          <br />
          my own conclusions.
        </p>
        <div className="winter-actions">
          <a
            className="work-link"
            href="#work"
            onClick={(e) => {
              e.preventDefault();
              navigateToSection("work");
            }}
          >
            Selected work <ArrowDown size={17} />
          </a>
          <a href={links.resume} target="_blank" rel="noopener noreferrer">
            Résumé <ArrowUpRight size={17} />
          </a>
        </div>
      </div>
      <button
        type="button"
        className="hearth"
        aria-label="Stoke cabin hearth"
        title="Stoke cabin hearth"
        aria-pressed={stoked}
        onClick={actions.toggleStoked}
      />
      <div className="winter-foot">
        <span>Waterloo, Ontario</span>
        <div className="scene-controls">
          <button
            type="button"
            aria-pressed={stoked}
            onClick={actions.toggleStoked}
          >
            <Flame size={14} aria-hidden="true" /> Hearth
          </button>
          <button
            type="button"
            disabled={osReducedMotion}
            onClick={actions.toggleMotionPaused}
          >
            {motionPaused ? <Play size={13} /> : <Pause size={13} />}
            {osReducedMotion
              ? "Reduced motion"
              : motionPaused
                ? "Play motion"
                : "Pause motion"}
          </button>
        </div>
      </div>
    </header>
  );
}
