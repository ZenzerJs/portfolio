"use client";
import {
  ViewTransition,
  useEffect,
  useLayoutEffect,
  useId,
  useState,
  useRef,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  ArrowUpRight,
  RotateCcw,
  BadgeCheck,
  Ban,
  Layers,
  X,
  ZoomIn,
  ZoomOut,
  Maximize2,
  ImageIcon,
  Timer,
  ArrowRight,
  Link2,
  Check,
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { useDemoState } from "./DemoSession";
import { acquireScrollLock } from "@/lib/scrollLock";
import { copyTextToClipboard } from "@/lib/clipboard";
import { useDemoVisibility } from "./useDemoVisibility";
import {
  buildAiLabSharePath,
  buildRippleSharePath,
  parseAiLabShareSearch,
  parseRippleShareSearch,
} from "./shareDemo";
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
    "I wrote",
    "Python scripts to automate weekly reports.",
    "Automated weekly reporting with Python",
    "saving 20 hours a week",
    "No hours recorded",
  ],
  [
    "I built a",
    "React dashboard for the support team.",
    "Built a support dashboard in React",
    "used by 500 people",
    "No user count recorded",
  ],
  [
    "I added",
    "unit tests to the checkout service.",
    "Added unit tests for checkout",
    "reaching 98% coverage",
    "No coverage figure recorded",
  ],
];
function Forge() {
  const [index, set] = useDemoState("forge-mode", 0);
  const [example, change] = useDemoState("forge-example", 0);
  const [action, evidence, edit, claim, reason] = examples[example];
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
        <p>
          {action} <span className="evidence">{evidence}</span>
        </p>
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
      {index === 1 && (
        <button className="repair-claim" onClick={() => set(0)}>
          Remove unsupported claim <ArrowRight size={14} />
        </button>
      )}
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
  {
    task: "EXP-001",
    name: "Text normalization",
    price: [0.074687, 0.224694],
    seconds: [38.74, 108.5],
  },
  {
    task: "EXP-003",
    name: "Code analysis",
    price: [0.178298, 0.128271],
    seconds: [65.81, 43.69],
  },
  {
    task: "EXP-006",
    name: "Transactional ledger",
    price: [0.521546, 0.18608],
    seconds: [135.9, 57.48],
  },
];
function subscribeToPopstate(update: () => void) {
  window.addEventListener("popstate", update);
  return () => window.removeEventListener("popstate", update);
}

const searchSnapshot = () => window.location.search;

function Lab({ home }: { home: boolean }) {
  const [index, set] = useDemoState("lab-task", 2),
    [round, replay] = useState(0),
    [copied, setCopied] = useState(false),
    [interacted, setInteracted] = useState(false),
    copyTimer = useRef<number | null>(null),
    run = runs[index];
  const urlSearch = useSyncExternalStore(
    subscribeToPopstate,
    searchSnapshot,
    () => "",
  );
  const sharedView = Boolean(!home && !interacted && parseAiLabShareSearch(urlSearch));
  const faster = run.seconds[0] < run.seconds[1] ? 0 : 1;
  const labels = ["Plain prompt", "Structured"];

  useLayoutEffect(() => {
    const parsed = parseAiLabShareSearch(urlSearch);
    if (parsed) set(parsed.taskIndex);
  }, [urlSearch, set]);

  useEffect(() => {
    return () => {
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    };
  }, []);

  function selectTask(nextIndex: number) {
    set(nextIndex);
    setInteracted(true);
    if (!home && window.location.pathname === "/projects/ai-lab") {
      history.replaceState(
        history.state,
        "",
        buildAiLabSharePath(runs[nextIndex].task),
      );
    }
  }

  async function copyComparison() {
    const shareUrl = `${window.location.origin}${buildAiLabSharePath(run.task)}`;
    const ok = await copyTextToClipboard(shareUrl);
    if (!ok) return;
    setCopied(true);
    if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopied(false), 2600);
  }

  return (
    <div className="lab">
      {sharedView && (
        <div className="shared-badge">Shared comparison · {run.task}</div>
      )}
      <div className="instrument-top">
        <small>{run.name}</small>
        <button
          type="button"
          className="replay-gauges"
          onClick={() => replay(round + 1)}
        >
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
      <div className="run-delta" aria-live="polite">
        <span>Structured cost</span>
        <div key={index} aria-hidden="true">
          {run.price.map((v, i) => (
            <i
              key={i}
              style={{
                transform: "scaleX(" + v / Math.max(...run.price) + ")",
              }}
            />
          ))}
        </div>
        <strong>
          {Math.abs(100 * (1 - run.price[1] / run.price[0])).toFixed(1)}%{" "}
          {run.price[1] > run.price[0] ? "more" : "less"}
        </strong>
      </div>
      <p className="lab-verdict">
        {index === 0
          ? "Both passed. On this short task, planning tripled the cost."
          : index === 1
            ? "Both passed. Planning saved about five cents on this analysis."
            : "Both passed. Planning saved about 34 cents on the ledger task."}
      </p>
      <Switch
        choices={runs.map((r) => r.task)}
        label="Choose coding task"
        value={index}
        select={selectTask}
      />
      <div className="share-demo">
        <button
          type="button"
          className="share-copy"
          onClick={copyComparison}
        >
          {copied ? (
            <Check size={14} aria-hidden="true" />
          ) : (
            <Link2 size={14} aria-hidden="true" />
          )}
          {copied ? "Comparison link copied" : "Copy this comparison"}
        </button>
        <span className="sr-only" role="status" aria-live="polite">
          {copied ? `Link copied for ${run.task} comparison.` : ""}
        </span>
      </div>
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
// All three bookmarks are derived from the same daily series as the chart.
const largestMove = equity.reduce(
  (lowest, row, i) =>
    i &&
    Number(row[1]) / Number(equity[i - 1][1]) <
      Number(equity[lowest][1]) / Number(equity[lowest - 1][1])
      ? i
      : lowest,
  1,
);
const lead = equity.reduce(
  (best, row, i) =>
    Number(row[2]) - Number(row[3]) >
    Number(equity[best][2]) - Number(equity[best][3])
      ? i
      : best,
  0,
);
const turns = [
  {
    i: largestMove,
    label: "Worst day",
    note: "The largest single-session percentage drop for equal weight in this replay.",
  },
  {
    i: lead,
    label: "Widest gap",
    note: "EWMA’s largest dollar lead over random forest. Compare it with the finish.",
  },
  {
    i: last,
    label: "Finish",
    note: "Equal weight finished ahead of both models after trading costs.",
  },
];
function Ripple({ home }: { home: boolean }) {
  const [index, set] = useDemoState("replay-view", 0),
    [sample, scrub] = useDemoState("replay-date", last),
    [copied, setCopied] = useState(false),
    [interacted, setInteracted] = useState(false),
    copyTimer = useRef<number | null>(null);
  const urlSearch = useSyncExternalStore(
    subscribeToPopstate,
    searchSnapshot,
    () => "",
  );
  const sharedView = Boolean(
    !home && !interacted && parseRippleShareSearch(urlSearch),
  );
  const id = useId(),
    row = equity[sample];

  useLayoutEffect(() => {
    const parsed = parseRippleShareSearch(urlSearch);
    if (!parsed) return;
    if (parsed.view !== undefined) set(parsed.view === "costs" ? 1 : 0);
    if (parsed.sampleIndex !== undefined) scrub(parsed.sampleIndex);
  }, [urlSearch, set, scrub]);

  useEffect(() => {
    return () => {
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    };
  }, []);

  function syncUrl(nextIndex: number, nextSample: number) {
    setInteracted(true);
    if (!home && window.location.pathname === "/projects/ripple") {
      history.replaceState(
        history.state,
        "",
        buildRippleSharePath(
          nextIndex === 1 ? "costs" : "equity",
          String(equity[nextSample][0]),
        ),
      );
    }
  }

  function updateView(nextIndex: number) {
    set(nextIndex);
    syncUrl(nextIndex, sample);
  }

  function updateSample(nextSample: number) {
    scrub(nextSample);
    syncUrl(index, nextSample);
  }

  async function copyReplay() {
    const shareUrl = `${window.location.origin}${buildRippleSharePath(
      index === 1 ? "costs" : "equity",
      String(row[0]),
    )}`;
    const ok = await copyTextToClipboard(shareUrl);
    if (!ok) return;
    setCopied(true);
    if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopied(false), 2600);
  }

  return (
    <div className="ticker">
      {sharedView && (
        <div className="shared-badge">
          Shared replay · {index === 1 ? "Trading costs" : String(row[0])}
        </div>
      )}
      <div className="instrument-top">
        <small>$10,000 start · USD</small>
        <button
          type="button"
          onClick={() => {
            scrub(last);
            set(0);
            syncUrl(0, last);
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
              onChange={(e) => updateSample(+e.target.value)}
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
        select={updateView}
      />
      {index === 0 ? (
        <div className="milestones">
          {turns.map(({ label, i }) => (
            <button
              type="button"
              key={label}
              aria-pressed={sample === i}
              onClick={() => updateSample(i)}
            >
              {label}
            </button>
          ))}
        </div>
      ) : home ? (
        <Link
          href="/projects/ripple"
          className="explain-cost"
          transitionTypes={["nav-forward"]}
        >
          Why did it cost more? <ArrowRight size={15} />
        </Link>
      ) : (
        <p className="cost-note">
          Random forest incurred $282.25 more in fees than EWMA. With the same
          fee per dollar traded, more turnover meant higher costs. It also
          finished $931.96 behind after fees.
        </p>
      )}
      {index === 0 && (
        <p className="cost-note replay-note">
          {turns.find((t) => t.i === sample)?.note ??
            "Each line tracks the same $10,000 investment after trading costs."}
        </p>
      )}
      <div className="share-demo">
        <button type="button" className="share-copy" onClick={copyReplay}>
          {copied ? (
            <Check size={14} aria-hidden="true" />
          ) : (
            <Link2 size={14} aria-hidden="true" />
          )}
          {copied ? "Replay link copied" : "Copy this replay"}
        </button>
        <span className="sr-only" role="status" aria-live="polite">
          {copied
            ? `Link copied for Ripple ${index === 1 ? "trading costs" : String(row[0])} view.`
            : ""}
        </span>
      </div>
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
function Viewer({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const panel = ref.current!;
    const release = acquireScrollLock();
    panel.showModal();
    return () => {
      panel.close();
      release();
    };
  }, []);
  return (
    <dialog
      className="demo-viewer"
      ref={ref}
      aria-label={title}
      data-lenis-prevent=""
      onCancel={close}
      onKeyDown={(e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="viewer-bar">
        <strong>{title}</strong>
        <button aria-label="Close viewer" onClick={close}>
          <X size={22} />
        </button>
      </div>
      {children}
    </dialog>
  );
}

export function Proof() {
  const [selected, set] = useDemoState<number[]>("graph-choice", [3, 13]);
  const [split, puzzle] = useDemoState("graph-split", false);
  const [large, enlarge] = useState(false);
  const hit = [
    selected.some((i) => i <= 8),
    selected.some((i) => i === 0 || i >= 9),
  ];
  const solved = hit.every(Boolean) && selected.length === (split ? 2 : 1);
  const dots = Array.from({ length: 17 }, (_, i) => {
    const angle = (((i - 1) % 8) * Math.PI) / 4;
    return i === 0
      ? [50, 50]
      : [(i < 9 ? 26 : 74) + Math.sin(angle) * 15, 50 + Math.cos(angle) * 31];
  });
  function choose(i: number) {
    set((old) => (old.includes(i) ? old.filter((j) => j !== i) : [...old, i]));
  }
  const phone = useSyncExternalStore(
    subscribeToViewport,
    phoneSnapshot,
    () => false,
  );
  function game(expanded = false) {
    const vertical = phone && expanded;
    const points = vertical ? dots.map(([x, y]) => [100 - y, x]) : dots;
    return (
      <>
        <small>
          {split
            ? "Challenge · Cover two separate edges"
            : "Challenge · Touch both edges with one vertex"}
        </small>
        <div
          className="hypergraph"
          data-vertical={vertical}
          data-solved={solved}
          onClick={(e) => {
            if ((e.target as Element).closest("button")) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const distances = points.map(([x, y], i) =>
              i === 0 && split
                ? Infinity
                : Math.hypot(
                    rect.x + (x * rect.width) / 100 - e.clientX,
                    rect.y + (y * rect.height) / 100 - e.clientY,
                  ),
            );
            const distance = Math.min(...distances);
            if (distance < Math.max(22, rect.width * 0.055))
              choose(distances.indexOf(distance));
          }}
        >
          <svg
            viewBox="0 0 400 200"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <g transform={vertical ? "matrix(0 .5 -2 0 400 0)" : undefined}>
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
                  cx={i ? 296 : 104}
                  cy="100"
                  rx={split ? 83 : 104}
                  ry="89"
                  fill={i ? "#9ff3da" : "#c2a6ff"}
                  fillOpacity={on ? 0.15 : 0.02}
                  stroke={i ? "#9ff3da" : "#c2a6ff"}
                  strokeDasharray={on ? "" : "4 6"}
                />
              ))}
            </g>
          </svg>
          {points.map(
            ([x, y], i) =>
              !(split && i === 0) && (
                <button
                  type="button"
                  key={i}
                  style={{ left: x + "%", top: y + "%" }}
                  aria-label={
                    i === 0
                      ? "Shared vertex"
                      : (vertical
                          ? i < 9
                            ? "Top"
                            : "Bottom"
                          : i < 9
                            ? "Left"
                            : "Right") +
                        " vertex " +
                        (((i - 1) % 8) + 1)
                  }
                  aria-pressed={selected.includes(i)}
                  onClick={() => choose(i)}
                />
              ),
          )}
        </div>
        <div className="proof-hint" aria-live="polite">
          {solved
            ? split
              ? "Solved. With no overlap, each edge needs its own vertex."
              : "Solved. The shared vertex touches both edges."
            : hit.every(Boolean)
              ? "Both covered. Can you do it with fewer?"
              : split
                ? "No shared point this time. How many do you need?"
                : "Choose a point on each side or in the overlap."}
        </div>
        <div className="proof-result">
          <span role="status">
            {selected.length} selected · {hit.filter(Boolean).length} of 2 edges
            hit
          </span>
          <button type="button" onClick={() => set([])}>
            <RotateCcw size={15} />
            Reset
          </button>
        </div>
        <div className="puzzle-actions">
          <button
            type="button"
            onClick={() => {
              puzzle(!split);
              set([]);
            }}
          >
            {split ? "Shared edges" : "Try separate edges"}{" "}
            <ArrowRight size={14} />
          </button>
          {!expanded && (
            <button
              type="button"
              className="puzzle-enlarge"
              onClick={() => enlarge(true)}
            >
              <Maximize2 size={15} aria-hidden="true" /> Enlarge puzzle
            </button>
          )}
        </div>
      </>
    );
  }
  return (
    <div className="proof">
      {game()}
      {large && (
        <Viewer title="Open Math Lab" close={() => enlarge(false)}>
          <div className="puzzle-zoom">{game(true)}</div>
        </Viewer>
      )}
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
const phoneQuery = "(max-width: 600px) and (orientation: portrait)";
const phoneSnapshot = () => window.matchMedia(phoneQuery).matches;
function subscribeToViewport(update: () => void) {
  const query = window.matchMedia(phoneQuery);
  query.addEventListener("change", update);
  return () => query.removeEventListener("change", update);
}

function InterfacePreview({
  image,
  title,
  close,
}: {
  image: string;
  title: string;
  close: () => void;
}) {
  const phone = useSyncExternalStore(
    subscribeToViewport,
    phoneSnapshot,
    () => false,
  );
  const [override, setDesktop] = useState<boolean>();
  const desktop = override ?? !phone;
  const [workspace, setWorkspace] = useState(true);
  const [zoom, setZoom] = useState(false);
  const path = workspace
    ? image.replace("/interfaces/", "/workspaces/")
    : image;
  const src = desktop ? path : path.replace(".png", "-mobile.png");
  return (
    <Viewer title={title + " interface"} close={close}>
      <div className="viewer-tools">
        <Switch
          label="Screen"
          choices={["Workspace", "Overview"]}
          value={workspace ? 0 : 1}
          select={(i) => setWorkspace(!i)}
        />
        <button onClick={() => setDesktop(!desktop)}>
          {desktop ? "Phone" : "Desktop"}
        </button>
        <button
          aria-label={zoom ? "Fit screen" : "Zoom in"}
          onClick={() => setZoom(!zoom)}
        >
          {zoom ? <ZoomOut size={19} /> : <ZoomIn size={19} />}
        </button>
      </div>
      <div className="viewer-frame" key={src} data-zoom={zoom}>
        <button
          className="screenshot"
          aria-label={zoom ? "Fit image" : "Enlarge image"}
          onClick={() => setZoom(!zoom)}
        >
          <Image
            src={src}
            width={desktop ? 1440 : 780}
            height={desktop ? 960 : 1560}
            unoptimized
            loading="eager"
            alt={
              title +
              (workspace ? " workspace" : " overview") +
              (desktop ? " on desktop" : " on phone")
            }
          />
        </button>
      </div>
      <div className="viewer-bottom">
        <a href={src} target="_blank" rel="noopener noreferrer">
          Original <ArrowUpRight size={14} />
        </a>
        <button onClick={close}>
          <Layers size={16} /> Return to demo
        </button>
      </div>
    </Viewer>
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
  const [preview, set] = useState(false);
  return (
    <ViewTransition name={"demo-" + slug} share="winter-demo" default="none">
      <div
        className={"experiment " + slug}
        id={navigable ? "demo-" + slug : undefined}
        role={navigable ? "group" : undefined}
        aria-label={navigable ? title + " demo" : undefined}
        tabIndex={navigable ? -1 : undefined}
        onFocus={(e) => {
          if (e.target === e.currentTarget) set(false);
        }}
      >
        {image && (
          <>
            {preview && (
              <InterfacePreview
                image={image}
                title={title}
                close={() => set(false)}
              />
            )}
            <div className="demo-tools">
              <span>
                <Layers size={15} /> Interactive demo
              </span>
              <button
                className="preview-link"
                aria-haspopup="dialog"
                aria-expanded={preview}
                onClick={() => set(true)}
              >
                <ImageIcon size={16} /> View interface
              </button>
            </div>
          </>
        )}
        <div className="workbench" ref={stage}>
          {slug === "resumeforge" ? (
            <Forge />
          ) : slug === "ai-lab" ? (
            <Lab home={!!navigable} />
          ) : slug === "ripple" ? (
            <Ripple home={!!navigable} />
          ) : (
            <Proof />
          )}
        </div>
      </div>
    </ViewTransition>
  );
}
