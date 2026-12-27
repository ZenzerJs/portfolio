"use client";
import Link from "next/link";
import { useState, type CSSProperties } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  ArrowLeftRight,
  RotateCcw,
  WandSparkles,
  Plane,
  NotebookPen,
  Blocks,
} from "lucide-react";
import { TechIcon } from "@/components/ui/TechIcon";
import { useBorealAtmosphereState } from "@/components/boreal/BorealAtmosphereContext";

const spells = [
  ["Ember", "#ffcf87", "#ff542f", 3],
  ["Frost", "#e2fdff", "#49cdff", 6],
  ["Void", "#ffcaff", "#b74aff", 5],
] as const;
function Arcane() {
  const [type, set] = useState(0);
  const [pulse, cast] = useState({ x: 50, y: 50, count: 0 });
  const [, core, glow, sides] = spells[type];
  return (
    <div
      className="arcane"
      style={{ "--glow": glow, "--core": core } as CSSProperties}
    >
      <button
        className="arena"
        aria-label="Cast a spell"
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          cast({
            x: e.detail ? (100 * (e.clientX - rect.left)) / rect.width : 50,
            y: e.detail ? (100 * (e.clientY - rect.top)) / rect.height : 50,
            count: pulse.count + 1,
          });
        }}
      >
        <svg
          className="sigil"
          viewBox="-150 -150 300 300"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
        >
          <circle r="130" strokeDasharray="1 7" strokeWidth="4" />
          <circle r="123" />
          <circle r="92" strokeDasharray="15 5" strokeWidth="2" />
          {Array.from({ length: sides * 2 }, (_, i) => (
            <g key={i} transform={"rotate(" + (i * 180) / sides + ")"}>
              <path d="M0 -117 L47 -30 L0 71 L-47 -30Z" opacity=".62" />
              <path d="M-8 -107L0 -119L8 -107L0 -99Z" fill={glow} />
              <path d="M-11 -138L0 -146L11 -138 M-4 -91L0 -81L4 -91" />
            </g>
          ))}
          <circle r="77" stroke={glow} />
          <circle r="51" strokeDasharray="3 3" />
          <circle r="9" fill="white" />
        </svg>
        <span
          className="blast"
          key={pulse.count + "-" + type}
          style={{ left: pulse.x + "%", top: pulse.y + "%" }}
          aria-hidden="true"
        >
          {Array.from({ length: 30 }, (_, i) => (
            <i
              key={i}
              style={
                {
                  "--angle": i * 12 + "deg",
                  "--distance": 60 + ((i * 47) % 120) + "px",
                } as CSSProperties
              }
            />
          ))}
        </span>
        <span className="cast-count" aria-live="polite">
          {pulse.count
            ? spells[type][0] + " · " + pulse.count + " cast"
            : "Tap anywhere to cast"}
        </span>
      </button>
      <div className="switcher">
        {spells.map(([name], i) => (
          <button
            key={name}
            aria-pressed={type === i}
            onClick={() => {
              set(i);
              cast({ x: 50, y: 50, count: 0 });
            }}
          >
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}
const cards = [
  [
    "Calculus",
    "d/dx (x³ + 2x)",
    "3x² + 2",
    "Apply the power rule to each term.",
    "Find the derivative.",
  ],
  [
    "Linear algebra",
    "(2, 3) · (4, −1)",
    "5",
    "Multiply each pair and add the products. 8 − 3 = 5.",
    "Calculate the dot product.",
  ],
  [
    "Data structures",
    "Binary search",
    "O(log n)",
    "On a sorted array, each comparison halves the search interval.",
    "What’s the worst-case time complexity?",
  ],
];
function Notes() {
  const [card, next] = useState(0),
    [answer, flip] = useState(false);
  const [subject, question, solution, explain, prompt] = cards[card];
  return (
    <div className="notes">
      <div className="study-card" key={card + "-" + answer} aria-live="polite">
        <small>
          {subject} · {card + 1} / 3
        </small>
        <strong>{answer ? solution : question}</strong>
        <p>{answer ? explain : prompt}</p>
      </div>
      <div className="switcher">
        <button className="reveal" onClick={() => flip(!answer)}>
          {answer ? "Show question" : "Reveal answer"}
        </button>
        <button
          onClick={() => {
            next((card + 1) % cards.length);
            flip(false);
          }}
        >
          Next card →
        </button>
      </div>
    </div>
  );
}
const kits = [
  [
    "React",
    "TypeScript",
    "Next.js",
    "Git",
    "Vercel",
    "JavaScript",
    "HTML",
    "CSS",
  ],
  [
    "Python",
    "FastAPI",
    "Pytest",
    "Docker",
    "Linux",
    "PostgreSQL",
    "Ollama",
    "PyTorch",
  ],
];
function Stack() {
  const [kit, choose] = useState(0),
    [run, set] = useState(0);
  return (
    <div className="builder">
      <div className="tile-grid" key={kit + "-" + run}>
        {kits[kit].map((name, i) => (
          <span key={name} style={{ animationDelay: (7 - i) * 85 + "ms" }}>
            <TechIcon name={name} size={25} />
            {name}
          </span>
        ))}
      </div>
      <div className="switcher">
        {["Web", "Backend"].map((name, i) => (
          <button key={name} aria-pressed={kit === i} onClick={() => choose(i)}>
            {name}
          </button>
        ))}
        <button onClick={() => set(run + 1)}>
          <RotateCcw size={14} />
          Replay
        </button>
      </div>
    </div>
  );
}
// Approximate city centers for a great-circle illustration, independent of live routing.
const cities = [
  ["Vancouver", 49.28, -123.12],
  ["Seattle", 47.61, -122.33],
  ["San Francisco", 37.77, -122.42],
  ["Los Angeles", 34.05, -118.24],
  ["Kansas City", 39.1, -94.58],
  ["Dallas", 32.78, -96.8],
  ["Houston", 29.76, -95.37],
  ["Atlanta", 33.75, -84.39],
  ["Miami", 25.76, -80.19],
  ["Toronto", 43.65, -79.38],
  ["Boston", 42.36, -71.06],
  ["New York", 40.71, -74.01],
  ["Philadelphia", 39.95, -75.17],
  ["Monterrey", 25.69, -100.32],
  ["Guadalajara", 20.67, -103.35],
  ["Mexico City", 19.43, -99.13],
] as const;
function Route() {
  const [from, start] = useState(9),
    [to, end] = useState(15);
  const rad = Math.PI / 180;
  const [, lat, lon] = cities[from],
    [, destLat, destLon] = cities[to];
  const d =
    Math.sin(((lat - destLat) * rad) / 2) ** 2 +
    Math.cos(lat * rad) *
      Math.cos(destLat * rad) *
      Math.sin(((lon - destLon) * rad) / 2) ** 2;
  const km = Math.round(12742 * Math.asin(Math.sqrt(d)));
  const swap = () => {
    start(to);
    end(from);
  };
  const [a, b] = [from, to].map((i) => [
    28 + (cities[i][2] + 124) * 7.5,
    28 + (50 - cities[i][1]) * 5.8,
  ]);
  const path =
    "M" +
    a +
    " Q" +
    (a[0] + b[0]) / 2 +
    " " +
    (Math.min(a[1], b[1]) - 38) +
    " " +
    b;
  return (
    <div className="trip">
      <div className="instrument-top">
        <small>Host cities · Air distance</small>
        <b aria-live="polite">{km.toLocaleString("en-CA")} km</b>
      </div>
      <svg
        viewBox="0 0 456 230"
        aria-label={cities[from][0] + " to " + cities[to][0]}
        role="img"
      >
        <path
          d="M13 14L27 27 38 32 28 37 20 36 19 64 25 78 30 87 35 103 56 115 75 121 80 141 106 171 97 146 92 123 132 175 153 199 211 219 235 218 257 196 275 185 274 173 250 176 240 193 222 194 205 184 199 163 201 153 222 144 236 137 257 139 269 144 281 140 307 139 320 145 328 160 346 176 355 172 350 154 340 134 356 114 383 102 379 91 406 77 430 75 432 68 417 67 452 44 453 1H12Z"
          fill="#a6f7e51a"
          stroke="#94fbdf66"
        />
        <path
          d="M31 34H252L302 57 329 70 388 63 416 44 M75 121L143 129 164 143 185 142 201 153"
          stroke="#94fbdf55"
          fill="none"
          strokeDasharray="4 4"
        />
        {cities.map(([city, y, x]) => (
          <circle
            key={city}
            cx={28 + (x + 124) * 7.5}
            cy={28 + (50 - y) * 5.8}
            r="3"
            fill="#9ddfd8"
          />
        ))}
        <path
          key={path}
          d={path}
          className="flight"
          stroke="#ffdb8a"
          strokeWidth="2.4"
          fill="none"
          pathLength="1"
        />
        {[a, b].map(([x, y], i) => (
          <g key={i} fill="#ffdb8a">
            <circle cx={x} cy={y} r={10} opacity=".25" />
            <circle cx={x} cy={y} r={5} />
          </g>
        ))}
      </svg>
      <div className="itinerary">
        {[from, to].map((current, i) => (
          <label key={i}>
            {i ? "To" : "From"}
            <select
              value={current}
              onChange={(e) => (i ? end : start)(+e.target.value)}
            >
              {cities.map(([name], j) => (
                <option key={name} value={j} disabled={j === (i ? from : to)}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        ))}
        <button aria-label="Swap cities" onClick={swap}>
          <ArrowLeftRight size={18} />
        </button>
      </div>
    </div>
  );
}
const projects = [
  {
    slug: "arcane-hand-casting",
    title: "Arcane Handcasting",
    icon: WandSparkles,
    copy: "A browser arena I built with a friend. Try this touch version, or use hand tracking in the full game.",
    Demo: Arcane,
  },
  {
    slug: "note-creator",
    title: "NoteCreator",
    icon: NotebookPen,
    copy: "I turn lecture notes into study guides and Anki decks. Try three sample flashcards.",
    Demo: Notes,
  },
  {
    slug: "stacktris",
    title: "Stacktris",
    icon: Blocks,
    copy: "A Python tool for animated GitHub READMEs. Pick a stack to replay the tile animation.",
    Demo: Stack,
  },
  {
    slug: "wc26-travel-mapper",
    title: "WC26 Travel Mapper",
    icon: Plane,
    copy: "Compare straight-line distances between 16 host cities. The full app plans routes between venues.",
    Demo: Route,
  },
];
export function Playground({
  only,
  links,
}: {
  only?: string;
  links?: Record<string, string>;
}) {
  const [selected, select] = useState(0);
  const { motionPaused } = useBorealAtmosphereState();
  const project = only
    ? projects.find((p) => p.slug === only)
    : projects[selected];
  if (!project) return null;
  const { slug, Demo, title, copy } = project;
  return (
    <div
      className={"playground" + (only ? " single" : "")}
      data-paused={motionPaused}
    >
      {!only && (
        <div className="chooser" role="group" aria-label="Side project demos">
          {projects.map(({ title, icon: Icon }, i) => (
            <button
              key={title}
              aria-pressed={i === selected}
              onClick={() => select(i)}
            >
              <Icon size={20} />
              {title}
              <ArrowRight size={18} />
            </button>
          ))}
        </div>
      )}
      <div className="side-show">
        <div key={slug} className={"side-scene " + slug}>
          <Demo />
        </div>
        <div className="side-copy">
          <strong>{title}</strong>
          <p>{copy}</p>
          {!only && (
            <div className="journal-links">
              <Link href={"/projects/" + slug}>
                Case study <ArrowRight size={16} />
              </Link>
              {links?.[slug] && (
                <a href={links[slug]}>
                  Open project <ArrowUpRight size={16} />
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
