"use client";

import Image from "next/image";
import Link from "next/link";
import { useLayoutEffect, useRef, useState, type TouchEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  GitCommitHorizontal,
  Maximize2,
  Monitor,
  Smartphone,
  Snowflake,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { acquireScrollLock } from "@/lib/scrollLock";
import { capture, versions, type Device, type Section } from "./versions";

const sections = {
  home: "Home",
  work: "Projects",
  systems: "Systems",
} as const;
const devices = ["desktop", "phone"] as const;

// The five points on the route match the ends of the four SVG curves.
const heights = [48, 22, 46, 16, 32];
const trail =
  "M0 48 C94 48 155 22 250 22 S406 46 500 46 S655 16 750 16 S906 32 1000 32";

function Trail({
  index,
  select,
}: {
  index: number;
  select: (index: number) => void;
}) {
  const stops = useRef<HTMLDivElement>(null);
  return (
    <nav aria-label="Portfolio timeline" className="snow-route">
      <button
        className="snow-arrow"
        onClick={() => select(index - 1)}
        aria-label="Previous version"
      >
        <ArrowLeft />
      </button>
      <div
        className="snow-path"
        ref={stops}
        onKeyDown={(e) => {
          if (e.altKey || e.metaKey || e.ctrlKey) return;
          const buttons = Array.from(stops.current!.querySelectorAll("button"));
          const focused = buttons.indexOf(e.target as HTMLButtonElement);
          const next = {
            ArrowRight: (focused + 1) % buttons.length,
            ArrowLeft: (focused + buttons.length - 1) % buttons.length,
            Home: 0,
            End: buttons.length - 1,
          }[e.key];
          if (next === undefined) return;
          e.preventDefault();
          e.stopPropagation();
          buttons[next].focus();
          select(next);
        }}
      >
        <svg
          className="route-line"
          viewBox="0 0 1000 64"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d={trail} />
          <path
            d={trail}
            style={{ clipPath: `inset(0 ${100 - index * 25}% 0 0)` }}
          />
        </svg>
        {versions.map((v, i) => (
          <button
            key={v.commit}
            style={{ left: i * 25 + "%", top: heights[i] }}
            aria-current={index === i ? "step" : undefined}
            aria-label={`${v.date}, version ${i + 1}, ${v.title} ${v.accent}`}
            onClick={() => select(i)}
          >
            <span>
              <svg viewBox="0 0 32 32" aria-hidden="true">
                <path
                  d="M16 0 Q18 14 32 16 Q18 18 16 32 Q14 18 0 16 Q14 14 16 0Z"
                  fill="currentColor"
                />
              </svg>
            </span>
            {v.date}
            {i === versions.length - 1 && <TrailCabin />}
          </button>
        ))}
      </div>
      <button
        className="snow-arrow"
        onClick={() => select(index + 1)}
        aria-label="Next version"
      >
        <ArrowRight />
      </button>
    </nav>
  );
}

function TrailCabin() {
  return (
    <svg className="trail-cabin" viewBox="0 0 94 54" aria-hidden="true">
      <path
        fill="#0a2134"
        d="M10 46 0 48 8 36 3 38 11 25 7 26 15 10 22 26 19 25 25 36 21 35 27 47ZM65 46 73 34 70 35 77 24 74 25 80 13 87 26 84 25 91 37 87 35 94 49Z"
      />
      <path
        fill="#392c32"
        stroke="#152135"
        strokeWidth="2"
        d="M26 48V29L40 13 54 30H69V48Z"
      />
      <path fill="#6e4950" d="M26 48V29L40 13 54 30V48Z" />
      <path fill="#b1deee" d="M18 33 38 9H61L76 31 54 33 39 16 24 33Z" />
      <path
        fill="#f5fcff"
        d="M18 33 38 9H61L64 13 41 14 56 33H51L39 17 24 33Z"
      />
      <path fill="#263649" d="M56 7H63V20L56 18Z" />
      <path fill="#e1faff" d="M54 5H64V8H54Z" />
      <path
        className="trail-fire"
        fill="#ffbe68"
        d="M30 33H36V41H30ZM41 33H48V47H41ZM58 35H65V41H58ZM37 24H42V29H37Z"
      />
      <path fill="#c0e8fb" d="M0 50Q23 43 45 46T94 49L76 51 39 50 23 52Z" />
    </svg>
  );
}

function Snapshot({
  number,
  device,
  section,
}: {
  number: number;
  device: Device;
  section: Section;
}) {
  const phone = device === "phone";
  return (
    <Image
      key={capture(number, device, section)}
      src={capture(number, device, section)}
      width={phone ? 390 : 1440}
      height={phone ? 844 : 900}
      alt={`Version ${number} · ${sections[section]} on ${device}`}
      unoptimized
      loading="eager"
      draggable={false}
    />
  );
}

function Viewer({
  number,
  section,
  initial,
  close,
}: {
  number: number;
  section: Section;
  initial: Device;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [device, setDevice] = useState(initial);
  const [zoom, setZoom] = useState(false);

  useLayoutEffect(() => {
    const panel = dialog.current!;
    const release = acquireScrollLock();
    panel.showModal();
    return () => {
      panel.close();
      release();
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      className="time-viewer"
      aria-label={`Version ${number} · ${sections[section]}`}
      onCancel={close}
      onKeyDown={(e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      data-lenis-prevent=""
    >
      <div className="time-tools">
        <span>
          V{number} · {sections[section]}
        </span>
        {devices.map((type) => (
          <button
            key={type}
            aria-label={type === "phone" ? "Phone" : "Desktop"}
            aria-pressed={device === type}
            onClick={() => {
              setDevice(type);
              setZoom(false);
            }}
          >
            {type === "phone" ? <Smartphone /> : <Monitor />}
          </button>
        ))}
        <button
          aria-label={zoom ? "Zoom out" : "Zoom in"}
          onClick={() => setZoom(!zoom)}
        >
          {zoom ? <ZoomOut /> : <ZoomIn />}
        </button>
        <button onClick={close} aria-label="Close screenshot">
          <X />
        </button>
      </div>
      <div
        className="time-zoom"
        data-zoom={zoom}
        data-device={device}
        key={device}
        tabIndex={0}
        role="region"
        aria-label="Screenshot"
      >
        <Snapshot number={number} device={device} section={section} />
      </div>
    </dialog>
  );
}

export function Timeline() {
  const [index, setIndex] = useState(0);
  const [section, setSection] = useState<Section>("home");
  const [viewer, setViewer] = useState<Device | null>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const version = versions[index];
  const number = index + 1;
  const screens: Section[] = version.systems
    ? ["home", "work", "systems"]
    : ["home", "work"];

  function select(next: number) {
    const target = (next + versions.length) % versions.length;
    if (target === index) return;
    if (section === "systems") setSection("home");
    setIndex(target);
  }

  function swipe(e: TouchEvent) {
    const origin = start.current;
    start.current = null;
    if (!origin || e.touches.length) return;
    const dx = e.changedTouches[0].clientX - origin.x;
    const dy = e.changedTouches[0].clientY - origin.y;
    if (Math.abs(dx) > Math.max(42, 1.5 * Math.abs(dy))) {
      select(index + (dx < 0 ? 1 : -1));
    }
  }

  return (
    <div
      className="time-trail"
      data-stop={number}
      onKeyDown={(e) => {
        if (viewer || e.altKey || e.metaKey || e.ctrlKey) return;
        if (e.key === "ArrowRight") select(index + 1);
        if (e.key === "ArrowLeft") select(index - 1);
      }}
    >
      <div
        className="time-stage"
        onTouchStart={(e) => {
          const touch = e.touches[0];
          start.current =
            e.touches.length === 1
              ? { x: touch.clientX, y: touch.clientY }
              : null;
        }}
        onTouchEnd={swipe}
        onTouchCancel={() => {
          start.current = null;
        }}
      >
        <div className="time-story">
          <h1>
            <Snowflake size={17} aria-hidden="true" /> Portfolio evolution{" "}
            <span>/ 2026</span>
          </h1>
          <div aria-live="polite" aria-atomic="true">
            <div key={number} className="time-copy">
              <h2>
                <span className="sr-only">Version {number}. </span>
                {version.title} <i>{version.accent}</i>
              </h2>
              <p>{section === "home" ? version.story : version[section]}</p>
            </div>
          </div>
          <div className="time-details">
            <strong>V{number}</strong>
            <span>{version.projects} projects</span>
            <a
              href={
                "https://github.com/ZenzerJs/portfolio/commit/" + version.commit
              }
              target="_blank"
              rel="noopener noreferrer"
              aria-label={
                "View commit " + version.commit.slice(0, 7) + " on GitHub"
              }
            >
              <GitCommitHorizontal size={18} />
              {version.commit.slice(0, 7)}
              <ArrowUpRight size={14} />
            </a>
          </div>
        </div>
        <div className="time-gallery">
          <div className="time-pair">
            {devices.map((device) => (
              <button
                className={"time-" + device}
                key={device}
                onClick={(event) => {
                  // Safari doesn't focus tapped buttons, so give the dialog a return target.
                  event.currentTarget.focus({ preventScroll: true });
                  setViewer(device);
                }}
                aria-label={`Enlarge ${device} screenshot`}
              >
                <Snapshot device={device} number={number} section={section} />
                <Maximize2 size={16} aria-hidden="true" />
              </button>
            ))}
          </div>
          <div
            className="time-tabs"
            role="group"
            aria-label="Screenshot section"
          >
            {screens.map((key) => (
              <button
                key={key}
                aria-pressed={section === key}
                onClick={() => setSection(key)}
              >
                {sections[key]}
              </button>
            ))}
          </div>
        </div>
      </div>
      <Trail index={index} select={select} />
      <div className="time-exit">
        <Link href="/">
          <ArrowLeft size={16} /> Back to the cabin
        </Link>
        <span>
          {number} / {versions.length}
        </span>
      </div>
      {viewer && (
        <Viewer
          initial={viewer}
          number={number}
          section={section}
          close={() => setViewer(null)}
        />
      )}
    </div>
  );
}
