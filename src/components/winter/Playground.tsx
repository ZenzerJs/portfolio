"use client";
import Link from "next/link";
import { useContext, useState, type CSSProperties } from "react";
import { ArrowRight, ArrowUpRight, ArrowLeftRight } from "lucide-react";
import { SideSelection, sideDemos } from "./DemoNavigator";
import { useDemoState } from "./DemoSession";
import { Stack } from "./Stack";
import { useDemoVisibility } from "./useDemoVisibility";
import { useBorealAtmosphereState } from "@/components/boreal/BorealAtmosphereContext";

const spells = [
  ["Ember", "#ffcf87", "#ff542f", 3],
  ["Frost", "#e2fdff", "#49cdff", 6],
  ["Void", "#ffcaff", "#b74aff", 5],
] as const;
const gestures = [
  ["Aegis Ward", "Hold one open palm steady."],
  ["Storm Weave", "Spread both hands side by side."],
  ["Void Singularity", "Stack your palms, then pull apart."],
];
function HandPose({ type }: { type: number }) {
  const id = "palm-" + type;
  return (
    <svg width="56" height="50" viewBox="0 0 64 54" aria-hidden="true">
      <defs>
        <path
          id={id}
          d="M12 44C11 35 3 33 2 25Q2 21 6 23L12 28L9 10Q9 6 13 8L17 22L16 4Q18 0 20 4L22 21L24 6Q26 2 28 7L27 22L31 12Q34 9 35 13L33 30Q33 36 28 44Z M14 30Q20 26 25 31 M14 47H28"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeWidth="2"
        />
      </defs>
      {type === 0 ? (
        <use href={"#" + id} transform="translate(13 1)" />
      ) : type === 1 ? (
        <>
          <use href={"#" + id} transform="translate(0 8) scale(.79)" />
          <use href={"#" + id} transform="translate(64 8) scale(-.79 .79)" />
        </>
      ) : (
        <>
          <use
            href={"#" + id}
            transform="translate(8 21) rotate(-85) scale(.65)"
          />
          <use
            href={"#" + id}
            transform="translate(55 33) rotate(95) scale(.65)"
          />
        </>
      )}
    </svg>
  );
}
function Arcane() {
  const [type, set] = useDemoState("spell", 0);
  const [chain, link] = useDemoState<number[]>("spell-chain", []);
  const [pulse, cast] = useDemoState("spell-pulse", { x: 50, y: 50, count: 0 });
  const [, core, glow, sides] = spells[type];
  return (
    <div
      className="arcane"
      style={{ "--glow": glow, "--core": core } as CSSProperties}
    >
      <div className="spell-chain" role="status">
        {Array.from({ length: 3 }, (_, i) => (
          <i key={i} style={{ background: spells[chain[i]]?.[2] }} />
        ))}
        {new Set(chain).size === 3
          ? "Triad cast · all three elements"
          : "Chain three different elements"}
      </div>
      <button
        type="button"
        className="arena"
        data-triad={new Set(chain).size === 3}
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          link((old) => [...old.slice(-2), type]);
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
          {Array.from({ length: pulse.count ? 24 : 0 }, (_, i) => (
            <i
              key={i}
              style={
                {
                  "--angle": i * 15 + "deg",
                  "--distance": 60 + ((i * 47) % 120) + "px",
                } as CSSProperties
              }
            />
          ))}
        </span>
        <span className="cast-action">Cast a spell</span>
      </button>
      <div className="cast-status" role="status" aria-live="polite">
        {pulse.count
          ? spells[type][0] +
            " · " +
            pulse.count +
            (pulse.count === 1 ? " cast" : " casts")
          : spells[type][0] + " selected · Tap the sigil above"}
      </div>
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
      <div className="pose-guide">
        <HandPose type={type} />
        <span>
          <b>In the full game · {gestures[type][0]}</b>
          {gestures[type][1]}
        </span>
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
const handwriting = [
  "M14 40q-6 -12 4 -17t-1 20l6 -31m11 -4 -9 42m13 -10q-7 -11 4 -17t-1 19l6 -30m5 14 9 14m2 -17 -14 18m28 -28q-12 16 -2 34m8 -22 13 15m1 -18 -17 20m20 -32q14 -7 6 2q9 7 -5 8m16 9h16m-8 -9v19m18 -17q14 -13 12 0l-16 17h14m6 -16 10 16m2 -17 -15 19m25 -31q7 22 -3 37",
  "M20 12q-12 19 -1 32m7 -22q11 -14 12 0l-13 14h14m7 0 -3 8m12 -24q16 -9 7 3q11 10 -7 14m19 -25q10 20 -2 32M90 28h2m19 -17q-11 19 -2 32m15 -28 -9 15h18m-6 -13v23m12 -4 -3 7m9 -15h9m7 -10 5 -4 -2 24m12 -27q9 20 -1 33",
  "M5 17h74v27H5ZM23 17v27M42 17v27M60 17v27M42 9v15l-5 -5m5 5 5 -5M87 30h19l-5 -5m5 5 -5 5m13 -17h39v26h-39ZM133 17v27m26 -14h16l-5 -5m5 5 -5 5m12 -16h17v25h-17Z",
];
function Notes() {
  const [card, next] = useDemoState("note", 0),
    [answer, flip] = useDemoState("answer", false);
  const [raw, showRaw] = useDemoState("raw-note", false);
  const [subject, question, solution, explain, prompt] = cards[card];
  return (
    <div className="notes">
      <div className="note-steps">
        <button aria-pressed={raw} onClick={() => showRaw(true)}>
          Sample notes
        </button>
        <ArrowRight size={15} />
        <button aria-pressed={!raw} onClick={() => showRaw(false)}>
          Study card
        </button>
      </div>
      <div
        className="study-card"
        data-raw={raw}
        key={card + "-" + answer + raw}
        aria-live="polite"
      >
        <small>
          {subject} · {card + 1} / 3
        </small>
        {raw ? (
          <>
            <svg viewBox="0 0 205 56" role="img" aria-label={question}>
              <path
                d={handwriting[card]}
                stroke="#36519a"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
                pathLength="1"
              />
            </svg>
            <p>{prompt}</p>
          </>
        ) : (
          <>
            <strong>{answer ? solution : question}</strong>
            <p>{answer ? explain : prompt}</p>
          </>
        )}
      </div>
      <div className="switcher">
        <button
          className="reveal"
          onClick={() => {
            if (raw) {
              showRaw(false);
              flip(false);
            } else flip(!answer);
          }}
        >
          {raw ? "Typeset card" : answer ? "Show question" : "Reveal answer"}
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
  const [from, start] = useDemoState("city-from", 9),
    [to, end] = useDemoState("city-to", 15);
  const [origin, pickOrigin] = useDemoState("pick-start", false);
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
        onClick={(event) => {
          const svg = event.currentTarget;
          const ctm = svg.getScreenCTM();
          if (!ctm) return;
          const point = new DOMPoint(
            event.clientX,
            event.clientY,
          ).matrixTransform(ctm.inverse());
          const distances = cities.map(([, lat, lon]) =>
            Math.hypot(
              point.x - (28 + (lon + 124) * 7.5),
              point.y - (28 + (50 - lat) * 5.8),
            ),
          );
          const nearest = Math.min(...distances);
          if (nearest * ctm.a > 24) return;
          const city = distances.indexOf(nearest);
          if (city === (origin ? to : from)) swap();
          else (origin ? start : end)(city);
          pickOrigin(!origin);
        }}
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
            r="4"
            stroke="#9ddfd8"
            strokeOpacity=".2"
            strokeWidth="7"
            fill="#9ddfd8"
          >
            <title>{city}</title>
          </circle>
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
      <div className="map-instruction">
        <span>Tap a city to set</span>
        <button aria-pressed={origin} onClick={() => pickOrigin(true)}>
          Origin
        </button>
        <button aria-pressed={!origin} onClick={() => pickOrigin(false)}>
          Destination
        </button>
      </div>
      <div className="itinerary">
        {[from, to].map((current, i) => (
          <label key={i}>
            {i ? "To" : "From"}
            <select
              value={current}
              onChange={(e) => {
                (i ? end : start)(+e.target.value);
                pickOrigin(i === 1);
              }}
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
    ...sideDemos[0],
    copy: "A browser arena I built with a friend. Try this touch version, or use hand tracking in the full game.",
    Demo: Arcane,
  },
  {
    ...sideDemos[1],
    copy: "I turn lecture notes into study guides and Anki decks. Try three sample flashcards.",
    Demo: Notes,
  },
  {
    ...sideDemos[2],
    copy: "I built a Python tool that turns a tech stack into an animated SVG. Watch 24 skills fall into place, or skip to the line clears.",
    Demo: Stack,
  },
  {
    ...sideDemos[3],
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
  const stage = useDemoVisibility();
  const [localIndex, setLocalIndex] = useState(0);
  const shared = useContext(SideSelection);
  const selected = shared?.index ?? localIndex;
  const select = shared?.choose ?? setLocalIndex;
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
      <div
        className="side-show"
        ref={stage}
        id={!only ? "demo-" + slug : undefined}
        tabIndex={!only ? -1 : undefined}
        role={!only ? "group" : undefined}
        aria-label={!only ? title + " demo" : undefined}
      >
        <div key={slug} className={"side-scene " + slug}>
          <Demo />
        </div>
        {!only && (
          <div className="side-copy">
            <strong>{title}</strong>
            <p>{copy}</p>
            <div className="journal-links">
              <Link
                transitionTypes={["nav-forward"]}
                href={"/projects/" + slug}
              >
                Case study <ArrowRight size={16} />
              </Link>
              {links?.[slug] && (
                <a href={links[slug]} target="_blank" rel="noopener noreferrer">
                  Open project <ArrowUpRight size={16} />
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
