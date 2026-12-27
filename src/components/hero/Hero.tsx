"use client";
import { useEffect, useRef } from "react";
import { ArrowDown, ArrowUpRight, Flame, Pause, Play } from "lucide-react";
import {
  useBorealAtmosphereActions,
  useBorealAtmosphereState,
} from "@/components/boreal/BorealAtmosphereContext";
import { Navigation } from "@/components/winter/Navigation";
import { links } from "@/data/portfolio";
import { navigateToSection } from "@/lib/sectionNavigation";

export function Hero() {
  const stage = useRef<HTMLCanvasElement>(null);
  const actions = useBorealAtmosphereActions();
  const { motionPaused, osReducedMotion, stoked, snow, aurora } =
    useBorealAtmosphereState();
  useEffect(() => {
    const canvas = stage.current;
    if (
      !canvas ||
      !window.WebGL2RenderingContext ||
      osReducedMotion ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      (navigator as Navigator & { connection?: { saveData?: boolean } })
        .connection?.saveData
    )
      return;
    let disposed = false;
    let release: (() => void) | undefined;
    import("@/components/winter/scene")
      .then(async ({ createWinterScene }) => {
        if (
          disposed ||
          !canvas.getContext("webgl2", {
            alpha: true,
            powerPreference: "low-power",
          })
        )
          return;
        release = await createWinterScene(canvas, actions);
        if (disposed) release();
      })
      .catch(() => {
        canvas.style.opacity = "0";
      });
    return () => {
      disposed = true;
      release?.();
      canvas.style.opacity = "0";
    };
  }, [actions, osReducedMotion]);
  return (
    <header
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
