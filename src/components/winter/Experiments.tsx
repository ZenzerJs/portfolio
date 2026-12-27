"use client";
import { useState } from "react";
import { ArrowUpRight, Check, RotateCcw, Ban } from "lucide-react";
import Image from "next/image";
import { useBorealAtmosphereState } from "@/components/boreal/BorealAtmosphereContext";

function Switch({
  choices,
  value,
  select,
  label,
}: {
  choices: string[];
  value: number;
  select: (i: number) => void;
  label: string;
}) {
  return (
    <div className="switcher" role="group" aria-label={label}>
      {choices.map((choice, i) => (
        <button
          key={choice}
          aria-pressed={value === i}
          onClick={() => select(i)}
        >
          {choice}
        </button>
      ))}
    </div>
  );
}

function Forge() {
  const [index, set] = useState(0);
  return (
    <div className="paper">
      <small>Example · Original note</small>
      <p>I wrote Python scripts to automate weekly reports.</p>
      <hr />
      <small>Proposed edit</small>
      <p>
        Automated weekly reporting with Python
        {index === 1 && <mark>, saving 20 hours a week</mark>}.
      </p>
      <div role="status" className={index ? "warning" : "verified"}>
        {index ? (
          <>
            <Ban size={17} />
            Blocked · No hours recorded
          </>
        ) : (
          <>
            <Check size={17} />
            Supported by the source
          </>
        )}
      </div>
      <Switch
        label="Try a résumé edit"
        choices={["Cited edit", "Add a claim"]}
        value={index}
        select={set}
      />
    </div>
  );
}

// Public dashboard snapshot, IDs 1/2, 9/10 and 13/14. Costs are usage estimates.
const runs = [
  { task: "EXP-001", price: [0.074687, 0.224694], seconds: [38.74, 108.5] },
  { task: "EXP-003", price: [0.178298, 0.128271], seconds: [65.81, 43.69] },
  { task: "EXP-006", price: [0.521546, 0.18608], seconds: [135.9, 57.48] },
];
function Lab() {
  const [index, set] = useState(2),
    run = runs[index];
  return (
    <div className="lab">
      <small>Estimated spend · Run 1</small>
      <div aria-live="polite">
        {["Plain prompt", "Structured workflow"].map((label, i) => (
          <div key={label} className="bar-row">
            <div>
              {label}
              <strong>${run.price[i].toFixed(4)}</strong>
            </div>
            <div className="track">
              <span
                style={{ transform: "scaleX(" + run.price[i] / 0.55 + ")" }}
              />
            </div>
            <small>{run.seconds[i].toFixed(2)} s · Passed</small>
          </div>
        ))}
      </div>
      <Switch
        choices={runs.map((r) => r.task)}
        label="Choose coding task"
        value={index}
        select={set}
      />
      <a
        className="source"
        href="https://github.com/ZenzerJs/Ai-Lab/blob/2c56bf7bbf58406105c97b644a970f9fbf285ff8/dashboard/public/data.json"
      >
        gemini-3.8-flash-low · Data <ArrowUpRight size={13} />
      </a>
    </div>
  );
}

const replay = [
  ["Equal weight", 20895.13, 38.89],
  ["EWMA forecast", 19516.36, 120.07],
  ["Random forest", 18584.4, 402.32],
] as const;
function Ripple() {
  const [index, set] = useState(0);
  const usd = new Intl.NumberFormat("en-CA", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return (
    <div className="lab">
      <small>$10,000 initial balance · USD</small>
      <div aria-live="polite">
        {replay.map(([label, end, cost]) => (
          <div key={label} className="bar-row">
            <div>
              {label}
              <strong>${usd.format(index ? cost : end)}</strong>
            </div>
            <div className="track">
              <span
                style={{
                  transform:
                    "scaleX(" + (index ? cost / 425 : end / 21500) + ")",
                }}
              />
            </div>
          </div>
        ))}
      </div>
      <Switch
        label="Choose backtest measure"
        choices={["Final equity", "Trading costs"]}
        value={index}
        select={set}
      />
      <a
        href="https://github.com/ZenzerJs/Ripple/blob/main/docs/phase4b-results.md"
        className="source"
      >
        2019–2026 · Exploratory replay <ArrowUpRight size={13} />
      </a>
    </div>
  );
}

// One shared vertex and two 9-vertex edges. This illustrates the definition only.
const dots = Array.from({ length: 17 }, (_, i) => {
  const angle = (((i - 1) % 8) * Math.PI) / 4;
  return i === 0
    ? [50, 50]
    : [(i < 9 ? 27 : 73) + Math.sin(angle) * 12, 50 + Math.cos(angle) * 29];
});
export function Proof() {
  const [selected, set] = useState([0]);
  const hit = [
    selected.some((i) => i <= 8),
    selected.some((i) => i === 0 || i >= 9),
  ];
  return (
    <div className="proof">
      <small>Choose vertices to touch both edges</small>
      <div className="hypergraph">
        <svg viewBox="0 0 400 200" aria-hidden="true">
          {hit.map((on, i) => (
            <ellipse
              key={i}
              cx={i ? 285 : 115}
              cy="100"
              rx="96"
              ry="89"
              fill={i ? "#9ff3da" : "#c2a6ff"}
              fillOpacity={on ? 0.15 : 0.02}
              stroke={i ? "#9ff3da" : "#c2a6ff"}
              strokeDasharray={on ? "" : "4 6"}
            />
          ))}
        </svg>
        {dots.map(([x, y], i) => (
          <button
            key={i}
            style={{ left: x + "%", top: y + "%" }}
            aria-label={
              i === 0
                ? "Shared vertex"
                : (i < 9 ? "Left" : "Right") + " vertex " + (((i - 1) % 8) + 1)
            }
            aria-pressed={selected.includes(i)}
            onClick={() =>
              set(
                selected.includes(i)
                  ? selected.filter((j) => j !== i)
                  : [...selected, i],
              )
            }
          />
        ))}
      </div>
      <div className="proof-result">
        <span role="status">
          {selected.length} selected · {hit.filter(Boolean).length} of 2 edges
          hit
        </span>
        <button onClick={() => set([])}>
          <RotateCcw size={15} />
          Reset
        </button>
      </div>
      <a
        href="https://github.com/ZenzerJs/math/tree/main/shan-transversal-r9"
        className="source"
      >
        Shan’s transversal problem <ArrowUpRight size={13} />
      </a>
    </div>
  );
}
export function Experiment({
  slug,
  image,
  title,
}: {
  slug: string;
  image?: string;
  title: string;
}) {
  const [preview, set] = useState(0);
  return (
    <div className={"experiment " + slug}>
      {preview && image ? (
        <a
          className="screenshot"
          href={image}
          aria-label={"Full screenshot of " + title}
        >
          <Image
            src={image}
            width={1200}
            height={800}
            sizes="(max-width: 760px) 90vw, 54vw"
            alt={title + " interface"}
          />
        </a>
      ) : slug === "resumeforge" ? (
        <Forge />
      ) : slug === "ai-lab" ? (
        <Lab />
      ) : slug === "ripple" ? (
        <Ripple />
      ) : (
        <Proof />
      )}
      {image && (
        <Switch
          label={title + " preview"}
          choices={["Interactive", "Screenshot"]}
          value={preview}
          select={set}
        />
      )}
    </div>
  );
}

export function Stack() {
  const [run, setRun] = useState(0);
  const { motionPaused } = useBorealAtmosphereState();
  return (
    <div className="stack">
      <div key={run} className={run && !motionPaused ? "dropping" : ""}>
        {[
          "TypeScript",
          "React",
          "Next.js",
          "Python",
          "SQL",
          "FastAPI",
          "Typst",
          "Lean 4",
        ].map((name, i) => (
          <span style={{ animationDelay: (7 - i) * 75 + "ms" }} key={name}>
            {name}
          </span>
        ))}
      </div>
      {!motionPaused && (
        <button onClick={() => setRun((v) => v + 1)}>
          <RotateCcw size={15} />
          Replay
        </button>
      )}
    </div>
  );
}
