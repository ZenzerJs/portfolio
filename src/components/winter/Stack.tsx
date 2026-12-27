import Link from "next/link";
import { useDemoState } from "./DemoSession";
import { createRef, useEffect, useRef, useState } from "react";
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

// The SVG is the source for the skill list. Related studies are examples
// of the discipline, not an assertion that each tool shipped in a project.
const trails = [
  [
    "TYPST|PRISMA|NODE.JS|TYPESCRIPT|VERCEL|NEXT.JS",
    "ResumeForge",
    "resumeforge",
  ],
  [
    "DOCKER|OLLAMA|SQLITE",
    "Clinical License Tracker",
    "clinical-license-tracker",
  ],
  ["LANGCHAIN|LANGGRAPH|FASTAPI", "AI Stock Analyst", "stock-analyst-agent"],
  ["PYTORCH|PYTHON", "Ripple", "ripple"],
  ["MEDIAPIPE", "Arcane Hand Casting", "arcane-hand-casting"],
  ["TAILWIND", "WC26 Travel Mapper", "wc26-travel-mapper"],
  [
    "REACT|JAVASCRIPT|HTML/CSS",
    "Creative Showcase",
    "bespoke-creative-showcase",
  ],
  ["JAVA", "Object-oriented programming", "cp213-oop"],
  ["SWIFT", "Scholar’s Spark", "scholars-spark"],
  ["GITHUB ACTIONS", "Stacktris", "stacktris"],
  ["VITEST|PLAYWRIGHT|CURSOR|CLAUDE|ANTIGRAVITY", "Ai-Lab", "ai-lab"],
];
export function Stack() {
  const host = useRef<HTMLDivElement>(null);
  const { motionPaused } = useBorealAtmosphereState();
  const [paused, setPaused] = useDemoState("stack-paused", false);
  const [playback] = useDemoState("stack-playback", createRef<number>());
  const [skills, setSkills] = useState<string[]>([]);
  const [skill, select] = useDemoState("stack-skill", "");
  const related = trails.find(([names]) => names.split("|").includes(skill));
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
        .p { cursor:pointer }
        .p:hover, .p[data-active] { filter:brightness(1.45) drop-shadow(0 0 5px #85fbff) }
        .p,.lc,.fl { animation-play-state:var(--stack-play, running) !important }
        :host([data-still="true"]) :is(.p,.lc,.fl) { animation:none !important }
      `;
      const labels: string[] = [];
      for (const piece of svg.querySelectorAll(".p")) {
        const label = piece.querySelector("text")?.textContent?.trim();
        if (!label) continue;
        labels.push(label);
        piece.setAttribute("data-skill", label);
        piece.addEventListener("click", () => {
          select(label);
          setPaused(true);
        });
      }
      setSkills(labels);
      root.replaceChildren(svg, css);
      // Open midway through a build so the first frame shows the output.
      for (const animation of svg.getAnimations({ subtree: true })) {
        animation.currentTime = playback.current ?? 8400;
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
      const time = root
        .querySelector("svg")
        ?.getAnimations({ subtree: true })[0]?.currentTime;
      if (typeof time === "number") playback.current = time;
      controller.abort();
      root.replaceChildren();
    };
  }, [select, setPaused, playback]);

  useEffect(() => {
    host.current?.shadowRoot
      ?.querySelectorAll("[data-skill]")
      .forEach((piece) => {
        piece.toggleAttribute(
          "data-active",
          piece.getAttribute("data-skill") === skill,
        );
      });
  }, [skill, skills]);

  function seek(ms: number) {
    const svg = host.current?.shadowRoot?.querySelector("svg");
    for (const animation of svg?.getAnimations({ subtree: true }) ?? []) {
      animation.currentTime = ms;
    }
    select("");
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
      {status === "ready" && (
        <div className="stack-skills">
          <select
            aria-label="Explore a skill"
            value={skill}
            onChange={(event) => {
              select(event.target.value);
              setPaused(Boolean(event.target.value));
            }}
          >
            <option value="">Pick a skill</option>
            {skills.map((label) => (
              <option key={label}>{label}</option>
            ))}
          </select>
          {related ? (
            <Link
              href={"/projects/" + related[2]}
              transitionTypes={["nav-forward"]}
            >
              Related · {related[1]} ↗
            </Link>
          ) : (
            <span>Tap a block to explore</span>
          )}
        </div>
      )}
    </div>
  );
}
