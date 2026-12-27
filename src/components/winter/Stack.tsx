import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
} from "lucide-react";
import { useBorealAtmosphereState } from "@/components/boreal/BorealAtmosphereContext";

// ZenzerJs/Stacktris@490ec98, output/stack.svg. Pin the reviewed, script-free
// file before inserting it inline. Its styles and #well clip belong to this board.
export const stackIntegrity =
  "sha256-fVvVdYTpVKAC1PbcQAetGqa1ywhza/Ahqp+zUbdTPdY=";
const finale = 13600;

export function Stack() {
  const host = useRef<HTMLDivElement>(null);
  const { motionPaused } = useBorealAtmosphereState();
  const [paused, setPaused] = useState(false);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">(
    "loading",
  );

  useEffect(() => {
    const node = host.current!;
    const root = node.shadowRoot ?? node.attachShadow({ mode: "open" });
    root.replaceChildren(document.createElement("slot"));
    const controller = new AbortController();
    async function load() {
      const result = await fetch("/winter/stack.svg", {
        integrity: stackIntegrity,
        signal: controller.signal,
      });
      if (!result.ok) throw new Error("Board unavailable");
      const svg = new DOMParser().parseFromString(
        await result.text(),
        "image/svg+xml",
      ).documentElement;
      if (controller.signal.aborted) return;
      const css = document.createElement("style");
      css.textContent = `
        svg { display:block; width:100%; height:auto }
        .p,.lc,.fl { animation-play-state:var(--stack-play, running) !important }
        :host([data-still="true"]) :is(.p,.lc,.fl) { animation:none !important }
      `;
      root.replaceChildren(svg, css);
      // Open midway through a build so the first frame shows the output.
      for (const animation of svg.getAnimations({ subtree: true })) {
        animation.currentTime = 8400;
      }
      setStatus("ready");
    }
    load().catch(() => {
      if (!controller.signal.aborted) {
        root.replaceChildren(document.createElement("slot"));
        setStatus("failed");
      }
    });
    return () => {
      controller.abort();
      root.replaceChildren();
    };
  }, []);

  function seek(ms: number) {
    const svg = host.current?.shadowRoot?.querySelector("svg");
    for (const animation of svg?.getAnimations({ subtree: true }) ?? []) {
      animation.currentTime = ms;
    }
    setPaused(false);
  }

  return (
    <div className="builder">
      <a
        className="stack-original"
        href="/winter/stack.svg"
        target="_blank"
        rel="noopener noreferrer"
      >
        Full-size SVG <ArrowUpRight size={14} />
      </a>
      <div
        ref={host}
        className="stack-board"
        data-still={motionPaused}
        data-frozen={paused}
      >
        {status === "failed" ? (
          <a href="https://github.com/ZenzerJs/Stacktris#readme">
            View the board on GitHub ↗
          </a>
        ) : (
          "Loading Stacktris…"
        )}
      </div>
      {status === "failed" ? null : motionPaused ? (
        <p>Still board · Motion paused</p>
      ) : (
        <div className="switcher" role="group" aria-label="Stacktris playback">
          <button
            disabled={status !== "ready"}
            onClick={() => setPaused(!paused)}
          >
            {paused ? <Play size={14} /> : <Pause size={14} />}
            {paused ? "Play" : "Pause"}
          </button>
          <button disabled={status !== "ready"} onClick={() => seek(finale)}>
            <SkipForward size={14} /> Finale
          </button>
          <button disabled={status !== "ready"} onClick={() => seek(0)}>
            <RotateCcw size={14} /> Replay
          </button>
        </div>
      )}
    </div>
  );
}
