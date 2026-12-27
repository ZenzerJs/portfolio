"use client";

import {
  createContext,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import {
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Map,
  X,
} from "lucide-react";
import { navigateToSection } from "@/lib/sectionNavigation";
import { acquireScrollLock } from "@/lib/scrollLock";
import { useBorealAtmosphereState } from "@/components/boreal/BorealAtmosphereContext";
import "./navigator.css";

import { demos, sideDemos, studies } from "./demos";
export { demos, sideDemos };

export const SideSelection = createContext<{
  index: number;
  choose: (index: number) => void;
} | null>(null);

const heights = [29, 19, 26, 17, 23, 33, 19, 26];
const path = heights.map((y, i) => (i + 0.5) * 50 + "," + y).join(" ");
const tone = (color: string) => ({ "--star": color }) as CSSProperties;

function Skyline() {
  return (
    <svg
      className="trail-sky"
      viewBox="0 0 400 64"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        fill="#8cc8f52b"
        d="M0 48L21 37 35 41 57 30 73 41 92 36 115 49 149 30 157 34 176 24 206 43 228 37 249 45 275 52 292 42 304 45 326 32 344 42 360 37 382 45 400 35V64H0Z"
      />
      <path
        fill="#bceeff66"
        d="M35 41L57 30 73 41 59 35 55 38 56 34ZM149 30L157 34 176 24 206 43 182 32 178 33 176 28 165 37 170 31 157 37ZM304 45L326 32 344 42 326 36 320 42 321 38Z"
      />
      <path
        fill="#09182b"
        d="M0 52L44 48 51 51 85 40 111 54 156 48 183 41 236 54 255 49 292 55 336 46 362 52 400 42V64H0Z"
      />
      <g fill="#cff5ff" opacity=".5">
        {Array.from({ length: 40 }, (_, i) => (
          <circle
            key={i}
            cx={(i * 93) % 400}
            cy={4 + ((i * i * 7) % 39)}
            r={i % 5 === 0 ? 0.95 : 0.55}
          />
        ))}
      </g>
      <polyline
        points={path}
        fill="none"
        stroke="#aed4ed99"
        strokeDasharray="2 3"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

function moveFocus(e: KeyboardEvent<HTMLDivElement>) {
  const items = Array.from(e.currentTarget.querySelectorAll("button"));
  const index = items.indexOf(e.target as HTMLButtonElement);
  if (index < 0) return;
  const vertical = e.currentTarget.classList.contains("trail-list");
  const columns =
    vertical && getComputedStyle(e.currentTarget).display === "grid";
  let next: number;
  switch (e.key) {
    case "Home":
      next = 0;
      break;
    case "End":
      next = items.length - 1;
      break;
    case "ArrowUp":
      if (!vertical) return;
      next = index - 1;
      break;
    case "ArrowDown":
      if (!vertical) return;
      next = index + 1;
      break;
    case "ArrowLeft":
      next = index - (columns ? studies.length : 1);
      break;
    case "ArrowRight":
      next = index + (columns ? studies.length : 1);
      break;
    default:
      return;
  }
  e.preventDefault();
  items[(next + items.length) % items.length].focus();
}

function Stars({ active, go }: { active: number; go: (i: number) => void }) {
  return (
    <div className="trail-stars" onKeyDown={moveFocus}>
      <Skyline />
      {demos.map(({ slug, title, color }, i) => (
        <button
          type="button"
          key={slug}
          aria-label={"Jump to " + title}
          aria-current={active === i ? "step" : undefined}
          style={
            {
              ...tone(color),
              "--altitude": (heights[i] / 64) * 100 + "%",
            } as CSSProperties
          }
          onClick={() => go(i)}
        >
          <svg
            viewBox="-12 -12 24 24"
            width="24"
            height="24"
            aria-hidden="true"
          >
            <path
              fill="currentColor"
              d="M0 -11Q1 -1 9 0Q1 1 0 11Q-1 1 -9 0Q-1 -1 0 -11Z"
            />
          </svg>
          <span aria-hidden="true">{title}</span>
        </button>
      ))}
    </div>
  );
}

export function DemoNavigator({ children }: { children: ReactNode }) {
  const [chapter, setChapter] = useState(0);
  const [side, setSide] = useState(0);
  const [jump, requestJump] = useState<{ index: number } | null>(null);
  const active = chapter === studies.length ? chapter + side : chapter;
  const current = demos[active];
  const bar = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const unlock = useRef<(() => void) | null>(null);
  const { motionPaused } = useBorealAtmosphereState();

  function release() {
    unlock.current?.();
    unlock.current = null;
  }
  function close() {
    dialog.current?.close();
    release();
  }
  function open() {
    const panel = dialog.current!;
    if (panel.open) return;
    panel.showModal();
    unlock.current = acquireScrollLock();
    panel.querySelector<HTMLButtonElement>('[aria-current="step"]')?.focus();
  }
  const go = useCallback((index: number) => {
    if (index >= studies.length) setSide(index - studies.length);
    setChapter(Math.min(index, studies.length));
    requestJump({ index });
  }, []);

  // Only user-initiated jumps blend two views. Deep links and history
  // restoration must land immediately, even before the first paint.
  function travel(index: number) {
    if (
      motionPaused ||
      !document.startViewTransition ||
      !bar.current?.isConnected
    ) {
      go(index);
      return;
    }
    const transition = document.startViewTransition(() =>
      flushSync(() => go(index)),
    );
    transition.types?.add("winter-jump");
  }

  useEffect(() => {
    const readLink = () => {
      const index = demos.findIndex((d) => location.hash === "#demo-" + d.slug);
      if (index !== -1) go(index);
    };
    readLink();
    window.addEventListener("hashchange", readLink);
    return () => {
      window.removeEventListener("hashchange", readLink);
      release();
    };
  }, [go]);

  // Select the side demo before measuring its panel. A long animated scroll
  // would flash all the intervening projects and update the marker repeatedly.
  useLayoutEffect(() => {
    if (!jump) return;
    const slug = demos[jump.index].slug;
    const target = document.getElementById("demo-" + slug);
    if (!target) return;
    const top =
      (bar.current?.offsetHeight ?? 68) +
      Math.max(
        10,
        bar.current ? parseFloat(getComputedStyle(bar.current).top) || 0 : 0,
      ) +
      14;
    const stage = target.querySelector<HTMLElement>(".side-scene") ?? target;
    const spare = window.innerHeight - top - stage.offsetHeight;
    // Always clear the primary actions. Include the side chooser when it fits.
    const mobile = window.matchMedia("(max-width: 820px)").matches;
    const sideDemo = jump.index >= studies.length;
    const controls = sideDemo
      ? target.closest(".playground")?.querySelector(".chooser")
      : target.closest(".story")?.querySelector(".journal-links");
    const lead = controls
      ? target.getBoundingClientRect().top -
        controls.getBoundingClientRect().top
      : 0;
    const extra = mobile
      ? !sideDemo || spare >= lead
        ? lead
        : 0
      : sideDemo
        ? 0
        : Math.max(0, spare * 0.42);
    // Lenis includes the root scroll padding in its target calculation.
    const padding = window.__lenis
      ? parseFloat(
          getComputedStyle(document.documentElement).scrollPaddingTop,
        ) || 0
      : 0;
    navigateToSection(target.id, {
      immediate: true,
      offset: padding - top - extra,
    });
    // Native fragment restoration can run after React restores a cached route.
    const frame = requestAnimationFrame(() => {
      if (
        !sideDemo &&
        mobile &&
        controls &&
        location.hash === "#" + target.id &&
        controls.getBoundingClientRect().top < top - 2
      ) {
        navigateToSection(target.id, {
          immediate: true,
          offset: padding - top - extra,
          updateHash: false,
          focus: false,
        });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [jump]);

  useEffect(() => {
    const sections = Array.from(
      document.querySelectorAll<HTMLElement>("#work > .story, #work > #skills"),
    );
    if (!window.IntersectionObserver || !sections.length) return;
    let observer: IntersectionObserver;
    function observe() {
      observer?.disconnect();
      // A narrow band near reading height. Use pixels as percentage margins
      // on an IntersectionObserver are relative to viewport width.
      const y = Math.round(window.innerHeight * 0.4);
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting)
              setChapter(sections.indexOf(entry.target as HTMLElement));
          }
        },
        { rootMargin: `-${y}px 0px -${window.innerHeight - y - 1}px 0px` },
      );
      sections.forEach((s) => observer.observe(s));
    }
    observe();
    window.addEventListener("resize", observe);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", observe);
    };
  }, []);

  function choose(index: number) {
    setSide(index);
    setChapter(studies.length);
    history.replaceState(history.state, "", "#demo-" + sideDemos[index].slug);
  }
  return (
    <SideSelection.Provider value={{ index: side, choose }}>
      <nav
        ref={bar}
        aria-label="Project demos"
        className="trail"
        style={tone(current.color)}
        data-paused={motionPaused}
      >
        <div className="trail-mini" aria-hidden="true">
          <Skyline />
        </div>
        <button
          type="button"
          className="trail-open"
          aria-haspopup="dialog"
          onClick={open}
        >
          <Map size={22} aria-hidden="true" />
          <span>
            <span className="trail-label">
              Demo map <ChevronDown size={14} aria-hidden="true" />
            </span>
            <strong>{current.title}</strong>
          </span>
        </button>
        <Stars active={active} go={travel} />
        <Link
          href={"/projects/" + current.slug}
          className="trail-study"
          aria-label={"Case study for " + current.title}
          transitionTypes={["nav-forward"]}
        >
          <BookOpen size={18} />
          <span>Case study</span>
        </Link>
        <span className="trail-count" aria-hidden="true">
          {active + 1}
          <span> / {demos.length}</span>
        </span>
        <button
          type="button"
          className="trail-arrow"
          aria-label="Previous demo"
          onClick={() => travel((active + demos.length - 1) % demos.length)}
        >
          <ChevronLeft size={20} />
        </button>
        <button
          type="button"
          className="trail-arrow"
          aria-label="Next demo"
          onClick={() => travel((active + 1) % demos.length)}
        >
          <ChevronRight size={20} />
        </button>
        <dialog
          className="trail-panel"
          ref={dialog}
          aria-labelledby="trail-heading"
          data-lenis-prevent=""
          onClose={release}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
              close();
            }
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          <div className="trail-sheet">
            <div className="trail-header">
              <h2 id="trail-heading">
                Choose a <i>demo</i>
              </h2>
              <button type="button" aria-label="Close demo map" onClick={close}>
                <X size={20} />
              </button>
            </div>
            <div className="trail-list" onKeyDown={moveFocus}>
              {demos.map(({ slug, title, action, icon: Icon, color }, i) => (
                <button
                  type="button"
                  key={slug}
                  style={tone(color)}
                  aria-current={i === active ? "step" : undefined}
                  onClick={() => {
                    close();
                    travel(i);
                  }}
                >
                  <Icon size={21} aria-hidden="true" />
                  <span>
                    <strong>{title}</strong>
                    <small>{action}</small>
                  </span>
                  <ChevronRight size={16} aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
        </dialog>
      </nav>
      {children}
    </SideSelection.Provider>
  );
}
