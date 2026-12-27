"use client";
import {
  useId,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from "react";
import {
  ArrowUpRight,
  RotateCcw,
  BadgeCheck,
  Ban,
  Layers,
  ImageIcon,
  Timer,
  ArrowRight,
} from "lucide-react";
import Image from "next/image";
import { useDemoVisibility } from "./useDemoVisibility";
import equity from "@/content/ripple-equity.json";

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
          type="button"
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

const examples = [
  [
    "I wrote Python scripts to automate weekly reports.",
    "Automated weekly reporting with Python",
    "saving 20 hours a week",
    "No hours recorded",
  ],
  [
    "I built a React dashboard for the support team.",
    "Built a support dashboard in React",
    "used by 500 people",
    "No user count recorded",
  ],
  [
    "I added unit tests to the checkout service.",
    "Added unit tests for checkout",
    "reaching 98% coverage",
    "No coverage figure recorded",
  ],
];
function Forge() {
  const [index, set] = useState(0);
  const [example, change] = useState(0);
  const [original, edit, claim, reason] = examples[example];
  return (
    <div className="paper">
      <svg
        className="clip"
        viewBox="0 0 32 80"
        fill="none"
        stroke="#956339"
        strokeWidth="3"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="M30 22v38C30 82 3 82 3 60V14C3-2 24-2 24 14V56C24 66 12 66 12 56V21" />
      </svg>
      <div className="paper-top">
        <small>Sample {example + 1} / 3</small>
        <button
          onClick={() => {
            change((example + 1) % examples.length);
            set(0);
          }}
        >
          Next example <ArrowRight size={14} />
        </button>
      </div>
      <div className="sheet-copy" key={example}>
        <small>Original note</small>
        <p>{original}</p>
        <small>Résumé edit</small>
        <p>
          <ins>{edit}</ins>
          {index === 1 && <mark>, {claim}</mark>}.
        </p>
      </div>
      <div role="status" className={index ? "warning" : "verified"}>
        {index ? (
          <>
            <Ban size={17} /> Blocked · {reason}
          </>
        ) : (
          <>
            <BadgeCheck size={18} /> Supported by the source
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
    [round, replay] = useState(0),
    run = runs[index];
  const faster = run.seconds[0] < run.seconds[1] ? 0 : 1;
  const labels = ["Plain prompt", "Structured"];
  return (
    <div className="lab">
      <div className="instrument-top">
        <small>Run 1 · Both passed</small>
        <button onClick={() => replay(round + 1)}>
          <RotateCcw size={14} />
          Replay
        </button>
      </div>
      <div className="gauges" key={round + "-" + index} aria-live="polite">
        {labels.map((label, i) => {
          const fraction = run.seconds[i] / 150;
          const duration = (run.seconds[i] / Math.max(...run.seconds)) * 1.6;
          return (
            <div
              className="gauge"
              key={label}
              style={
                {
                  "--duration": duration + "s",
                  "--arc": fraction,
                } as CSSProperties
              }
            >
              <div className="dial">
                <svg viewBox="0 0 160 160" fill="none" aria-hidden="true">
                  <circle
                    cx="80"
                    cy="80"
                    r="75"
                    stroke="currentColor"
                    strokeWidth="5"
                    opacity=".7"
                    pathLength="100"
                    strokeDasharray=".24 .76"
                  />
                  <circle
                    cx="80"
                    cy="80"
                    r="65"
                    stroke="currentColor"
                    opacity=".14"
                    strokeWidth="7"
                  />
                  <circle
                    className="reading"
                    cx="80"
                    cy="80"
                    r="65"
                    transform="rotate(-90 80 80)"
                    pathLength="1"
                    stroke="currentColor"
                    strokeWidth="7"
                    strokeLinecap="round"
                    strokeDasharray="1"
                    strokeDashoffset={1 - fraction}
                  />
                </svg>
                <div>
                  <strong>{run.seconds[i].toFixed(1)}</strong>
                  <small>seconds</small>
                </div>
              </div>
              <b>{label}</b>
              <span>${run.price[i].toFixed(4)} est.</span>
            </div>
          );
        })}
      </div>
      <div className="advantage" role="status">
        <Timer size={16} />
        {labels[faster]} finished{" "}
        {Math.abs(run.seconds[0] - run.seconds[1]).toFixed(1)} s sooner
      </div>
      <Switch
        choices={runs.map((r) => r.task)}
        label="Choose coding task"
        value={index}
        select={set}
      />
      <a
        className="source"
        target="_blank"
        rel="noopener noreferrer"
        href="https://github.com/ZenzerJs/Ai-Lab/blob/2c56bf7bbf58406105c97b644a970f9fbf285ff8/dashboard/public/data.json"
      >
        gemini-3.8-flash-low · Data <ArrowUpRight size={13} />
      </a>
    </div>
  );
}

// Session and equity columns from Ripple's public run. Use reported cost
// totals, since summing rounded session costs introduces rounding errors.
const source =
  "https://github.com/ZenzerJs/Ripple/blob/ac5b51bf3a52c7d0db4df6117501c0448c539550/frontend/public/runs/ripple-phase4b-to-6-lab.json";
const strategies = [
  ["Equal weight", 38.89, "#73ffe0"],
  ["EWMA", 120.07, "#b5bbff"],
  ["Random forest", 402.32, "#ffc679"],
] as const;
const last = equity.length - 1;
const money = new Intl.NumberFormat("en-CA", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const plotX = (i: number) => +((i * 440) / last).toFixed(2);
const plotY = (amount: number) =>
  +(145 - ((amount - 9000) / 13000) * 140).toFixed(2);
const curves = strategies.map(
  (_, j) =>
    "M" +
    equity
      .map((row, i) => plotX(i) + "," + plotY(Number(row[j + 1])))
      .join("L"),
);
function Ripple() {
  const [index, set] = useState(0),
    [sample, scrub] = useState(last);
  const id = useId(),
    row = equity[sample];
  return (
    <div className="ticker">
      <div className="instrument-top">
        <small>$10,000 start · USD</small>
        <button
          onClick={() => {
            scrub(last);
            set(0);
          }}
        >
          <RotateCcw size={14} />
          Reset
        </button>
      </div>
      <div className="plot">
        {index === 0 ? (
          <>
            <svg
              viewBox="0 0 440 154"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id={id} x2="0" y2="1">
                  <stop stopColor="#29ffcd" stopOpacity=".38" />
                  <stop offset="1" stopColor="#29ffcd" stopOpacity=".01" />
                </linearGradient>
              </defs>
              {[10, 53, 96, 139].map((y) => (
                <path
                  d={"M0 " + y + "h440"}
                  key={y}
                  stroke="#ffffff38"
                  strokeDasharray="3 5"
                />
              ))}
              <path d={curves[0] + "V154H0Z"} fill={"url(#" + id + ")"} />
              {strategies.map(([label, , color], j) => (
                <path
                  className="series"
                  key={label}
                  d={curves[j]}
                  fill="none"
                  stroke={color}
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                  pathLength="1"
                />
              ))}
              <path
                d={"M" + plotX(sample) + " 0v154"}
                stroke="white"
                opacity=".8"
              />
              {strategies.map(([label, , color], j) => (
                <circle
                  key={label}
                  cx={plotX(sample)}
                  cy={plotY(Number(row[j + 1]))}
                  r="4.5"
                  fill={color}
                  stroke="#041127"
                  strokeWidth="2"
                />
              ))}
            </svg>
            <input
              type="range"
              min="0"
              max={last}
              value={sample}
              aria-label="Replay date"
              aria-valuetext={String(row[0])}
              onChange={(e) => scrub(+e.target.value)}
            />
          </>
        ) : (
          <div className="cost-chart">
            {strategies.map(([label, cost, color]) => (
              <div key={label}>
                <span
                  style={{
                    background: color,
                    transform: "scaleX(" + cost / 420 + ")",
                  }}
                />
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="date-line">
        <small>{index ? "Full period" : "Drag to explore"}</small>
        <time>{index ? "2019 – 2026" : row[0]}</time>
      </div>
      <div className="quotes">
        {strategies.map(([name, cost, color], i) => (
          <div key={name}>
            <span style={{ color }}>{name}</span>
            <strong>${money.format(index ? cost : Number(row[i + 1]))}</strong>
          </div>
        ))}
      </div>
      <Switch
        choices={["Final equity", "Trading costs"]}
        label="Choose backtest measure"
        value={index}
        select={(i) => {
          set(i);
          scrub(last);
        }}
      />
      <a
        href={source}
        target="_blank"
        rel="noopener noreferrer"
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
  const [selected, set] = useState<number[]>([3, 13]);
  const hit = [
    selected.some((i) => i <= 8),
    selected.some((i) => i === 0 || i >= 9),
  ];
  return (
    <div className="proof">
      <small>Challenge · Touch both edges with one vertex</small>
      <div className="hypergraph">
        <svg viewBox="0 0 400 200" aria-hidden="true">
          {hit.map((on, i) => (
            <g
              key={i}
              opacity={on ? 0.48 : 0.09}
              stroke={i ? "#6efedf" : "#c2a6ff"}
              fill="none"
            >
              {Array.from({ length: 12 }, (_, k) => (
                <ellipse
                  key={k}
                  cx={i ? 292 : 108}
                  cy={100}
                  rx={83}
                  ry={32}
                  strokeWidth=".75"
                  transform={
                    "rotate(" + k * 15 + " " + (i ? 292 : 108) + " 100)"
                  }
                />
              ))}
            </g>
          ))}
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
      <div className="proof-hint">
        {hit.every(Boolean)
          ? selected.length === 1
            ? "Solved. The shared vertex touches both edges."
            : "Both covered. Can you do it with fewer?"
          : "Choose a point on each side or in the overlap."}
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
        target="_blank"
        rel="noopener noreferrer"
        className="source"
      >
        Shan’s transversal problem <ArrowUpRight size={13} />
      </a>
    </div>
  );
}
const phoneQuery = "(max-width: 600px)";
function subscribeToViewport(update: () => void) {
  const query = window.matchMedia(phoneQuery);
  query.addEventListener("change", update);
  return () => query.removeEventListener("change", update);
}

function InterfacePreview({ image, title }: { image: string; title: string }) {
  const phone = useSyncExternalStore(
    subscribeToViewport,
    () => window.matchMedia(phoneQuery).matches,
    () => false,
  );
  const src = phone ? image.replace(".png", "-mobile.png") : image;
  return (
    <a
      className="screenshot"
      href={src}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={"Full screenshot of " + title + " (opens in a new tab)"}
    >
      <Image
        src={src}
        width={phone ? 780 : 1440}
        height={phone ? 1560 : 960}
        sizes="(max-width: 600px) 280px, 510px"
        alt={title + " interface"}
      />
    </a>
  );
}

export function Experiment({
  navigable,
  slug,
  image,
  title,
}: {
  navigable?: boolean;
  slug: string;
  image?: string;
  title: string;
}) {
  const stage = useDemoVisibility();
  const [preview, set] = useState(0);
  return (
    <div
      className={"experiment " + slug}
      id={navigable ? "demo-" + slug : undefined}
      role={navigable ? "group" : undefined}
      aria-label={navigable ? title + " demo" : undefined}
      tabIndex={navigable ? -1 : undefined}
      onFocus={(e) => {
        if (e.target === e.currentTarget) set(0);
      }}
    >
      <div className="workbench" ref={stage} hidden={!!preview}>
        {slug === "resumeforge" ? (
          <Forge />
        ) : slug === "ai-lab" ? (
          <Lab />
        ) : slug === "ripple" ? (
          <Ripple />
        ) : (
          <Proof />
        )}
      </div>
      {image && (
        <>
          {preview === 1 && <InterfacePreview image={image} title={title} />}
          <button
            className="preview-link"
            aria-pressed={!!preview}
            onClick={() => set(1 - preview)}
          >
            {preview ? (
              <>
                <Layers size={16} />
                Return to demo
              </>
            ) : (
              <>
                <ImageIcon size={16} />
                View interface
              </>
            )}
          </button>
        </>
      )}
    </div>
  );
}
