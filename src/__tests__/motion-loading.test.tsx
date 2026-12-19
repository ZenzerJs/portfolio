// @vitest-environment happy-dom
import fs from "node:fs";
import path from "node:path";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  loadGsapMotion,
  loadLenis,
  shouldLoadDesktopMotion,
} from "@/lib/motionLoader";
import { observeOneShotReveal } from "@/lib/revealObserver";
import {
  scrollBus,
  scrollToTarget,
  SmoothScrollProvider,
} from "@/components/boreal/SmoothScrollProvider";

let mockPathname = "/";

vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
}));

const SRC_ROOT = path.resolve(process.cwd(), "src");

function resolveLocalModule(fromFile: string, specifier: string): string | null {
  let base: string;
  if (specifier.startsWith("@/")) {
    base = path.join(SRC_ROOT, specifier.slice(2));
  } else if (specifier.startsWith(".")) {
    base = path.resolve(path.dirname(fromFile), specifier);
  } else {
    return null;
  }

  const candidates = [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    `${base}.mts`,
    `${base}.js`,
    `${base}.mjs`,
    path.join(base, "index.ts"),
    path.join(base, "index.tsx"),
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate;
    }
  }
  return null;
}

function extractStaticValueImports(source: string): string[] {
  const specifiers: string[] = [];
  // Strip block and line comments to avoid matching commented-out code.
  const stripped = source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "");

  // Match static import/export-from declarations (excluding `import type` / `export type`).
  const importRegex =
    /(?:^|\n)\s*(?:import|export)\s+(?!type\b)(?:[^;\n]*?\s+from\s+)?["']([^"']+)["']/g;

  let match: RegExpExecArray | null;
  while ((match = importRegex.exec(stripped)) !== null) {
    const specifier = match[1];
    if (specifier) {
      specifiers.push(specifier);
    }
  }
  return specifiers;
}

function collectStaticImportGraph(entryFile: string): {
  visited: Set<string>;
  externalSpecifiers: Map<string, Set<string>>;
} {
  const visited = new Set<string>();
  const externalSpecifiers = new Map<string, Set<string>>();
  const queue = [entryFile];

  while (queue.length > 0) {
    const current = queue.pop()!;
    if (visited.has(current)) continue;
    visited.add(current);

    const source = fs.readFileSync(current, "utf8");
    for (const specifier of extractStaticValueImports(source)) {
      const resolved = resolveLocalModule(current, specifier);
      if (resolved) {
        if (!visited.has(resolved)) {
          queue.push(resolved);
        }
      } else {
        const importers = externalSpecifiers.get(specifier) ?? new Set<string>();
        importers.add(path.relative(process.cwd(), current));
        externalSpecifiers.set(specifier, importers);
      }
    }
  }

  return { visited, externalSpecifiers };
}

describe("Static import graph regression", () => {
  const forbiddenPackages = ["gsap", "gsap/ScrollTrigger", "lenis"];

  const entrypoints = [
    "src/app/layout.tsx",
    "src/app/projects/page.tsx",
    "src/app/projects/[slug]/page.tsx",
    "src/components/boreal/EditorialMotion.tsx",
    "src/components/SkillChipsMotion.tsx",
    "src/components/ui/SectionHeader.tsx",
  ];

  for (const entry of entrypoints) {
    it(`excludes static gsap/lenis imports from ${entry}`, () => {
      const fullPath = path.resolve(process.cwd(), entry);
      const { externalSpecifiers } = collectStaticImportGraph(fullPath);

      for (const pkg of forbiddenPackages) {
        const importers = externalSpecifiers.get(pkg);
        expect(
          importers ? Array.from(importers) : [],
          `Found static import of "${pkg}" reachable from ${entry}`,
        ).toEqual([]);
      }
    });
  }
});

describe("motionLoader device gating", () => {
  let reducedMotion = false;
  let coarsePointer = false;

  beforeEach(() => {
    reducedMotion = false;
    coarsePointer = false;
    vi.spyOn(window, "matchMedia").mockImplementation((query: string) => ({
      matches: query.includes("prefers-reduced-motion")
        ? reducedMotion
        : query.includes("pointer: coarse")
          ? coarsePointer
          : false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("gates desktop motion off on reduced motion and coarse pointers", async () => {
    expect(shouldLoadDesktopMotion()).toBe(true);

    reducedMotion = true;
    expect(shouldLoadDesktopMotion()).toBe(false);
    expect(await loadGsapMotion()).toBeNull();
    expect(await loadLenis()).toBeNull();

    reducedMotion = false;
    coarsePointer = true;
    expect(shouldLoadDesktopMotion()).toBe(false);
    expect(await loadGsapMotion()).toBeNull();
    expect(await loadLenis()).toBeNull();
  });
});

describe("observeOneShotReveal", () => {
  let reducedMotion = false;
  let observerCallback: IntersectionObserverCallback | null = null;
  let observeSpy: ReturnType<typeof vi.fn<(target: Element) => void>>;
  let unobserveSpy: ReturnType<typeof vi.fn<(target: Element) => void>>;

  beforeEach(() => {
    reducedMotion = false;
    observerCallback = null;
    observeSpy = vi.fn<(target: Element) => void>();
    unobserveSpy = vi.fn<(target: Element) => void>();

    vi.spyOn(window, "matchMedia").mockImplementation((query: string) => ({
      matches: query.includes("prefers-reduced-motion") ? reducedMotion : false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    class MockIntersectionObserver implements IntersectionObserver {
      readonly root = null;
      readonly rootMargin = "0px 0px -4% 0px";
      readonly thresholds = [0];
      constructor(cb: IntersectionObserverCallback) {
        observerCallback = cb;
      }
      observe = observeSpy;
      unobserve = unobserveSpy;
      disconnect = vi.fn();
      takeRecords = vi.fn(() => []);
    }

    vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("keeps elements already in viewport or under reduced motion cleanly at rest", () => {
    const el = document.createElement("div");
    vi.spyOn(el, "getBoundingClientRect").mockReturnValue({
      top: 100,
      bottom: 200,
      left: 0,
      right: 100,
      width: 100,
      height: 100,
      x: 0,
      y: 100,
      toJSON: () => ({}),
    });

    const onReveal = vi.fn();
    observeOneShotReveal(el, onReveal, { rootMargin: "0px 0px -1% 0px" });
    expect(el.getBoundingClientRect).not.toHaveBeenCalled();
    observerCallback?.([{ target: el, isIntersecting: true, boundingClientRect: new DOMRect(0, 100, 100, 100) } as unknown as IntersectionObserverEntry], {} as IntersectionObserver);
    expect(unobserveSpy).toHaveBeenCalledWith(el);
    expect(onReveal).not.toHaveBeenCalled();

    reducedMotion = true;
    vi.spyOn(el, "getBoundingClientRect").mockReturnValue({
      top: 2000,
      bottom: 2100,
      left: 0,
      right: 100,
      width: 100,
      height: 100,
      x: 0,
      y: 2000,
      toJSON: () => ({}),
    });
    expect(
      observeOneShotReveal(el, onReveal, {
        rootMargin: "0px 0px -2% 0px",
      }),
    ).toBeNull();
  });

  it("observes below-fold elements and fires one-shot reveal when intersecting", () => {
    const el = document.createElement("div");
    vi.spyOn(el, "getBoundingClientRect").mockReturnValue({
      top: 2000,
      bottom: 2100,
      left: 0,
      right: 100,
      width: 100,
      height: 100,
      x: 0,
      y: 2000,
      toJSON: () => ({}),
    });

    const onReveal = vi.fn();
    const cleanup = observeOneShotReveal(el, onReveal, {
      rootMargin: "0px 0px -3% 0px",
    });

    expect(cleanup).not.toBeNull();
    expect(observeSpy).toHaveBeenCalledWith(el);

    observerCallback?.([{ target: el, isIntersecting: false, boundingClientRect: new DOMRect(0, 2000, 100, 100) } as unknown as IntersectionObserverEntry], {} as IntersectionObserver);
    observerCallback?.(
      [
        {
          target: el,
          isIntersecting: true,
          boundingClientRect: { top: 400, bottom: 500 } as DOMRectReadOnly,
        } as unknown as IntersectionObserverEntry,
      ],
      {} as IntersectionObserver,
    );

    expect(onReveal).toHaveBeenCalledTimes(1);
    expect(unobserveSpy).toHaveBeenCalledWith(el);

    cleanup?.();
  });
});

describe("SmoothScrollProvider lazy loading and on-demand loop", () => {
  let container: HTMLDivElement;
  let root: Root;
  let reducedMotion = false;
  let coarsePointer = false;
  let rafQueue: Array<{ id: number; cb: FrameRequestCallback }>;
  let nextRafId: number;

  beforeEach(() => {
    (
      globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }
    ).IS_REACT_ACT_ENVIRONMENT = true;
    mockPathname = "/";
    reducedMotion = false;
    coarsePointer = false;
    rafQueue = [];
    nextRafId = 1;
    window.__lenis = null;
    Object.defineProperty(window, "innerHeight", {
      value: 800,
      configurable: true,
    });
    Object.defineProperty(window, "clientHeight", {
      value: 800,
      configurable: true,
    });
    Object.defineProperty(window, "scrollY", {
      value: 0,
      writable: true,
      configurable: true,
    });
    Object.defineProperty(document.documentElement, "scrollHeight", {
      value: 2400,
      configurable: true,
    });
    Object.defineProperty(document.documentElement, "clientHeight", {
      value: 800,
      configurable: true,
    });
    Object.defineProperty(document.body, "scrollHeight", {
      value: 2400,
      configurable: true,
    });

    vi.spyOn(window, "matchMedia").mockImplementation((query: string) => ({
      matches: query.includes("prefers-reduced-motion")
        ? reducedMotion
        : query.includes("pointer: coarse")
          ? coarsePointer
          : false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      const id = nextRafId++;
      rafQueue.push({ id, cb });
      return id;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation((id) => {
      rafQueue = rafQueue.filter((item) => item.id !== id);
    });

    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
    window.__lenis = null;
    vi.restoreAllMocks();
  });

  it("uses native scroll without instantiating Lenis on /projects", async () => {
    mockPathname = "/projects";

    await act(async () => {
      root.render(
        <SmoothScrollProvider>
          <div>Projects</div>
        </SmoothScrollProvider>,
      );
      await Promise.resolve();
    });

    expect(window.__lenis).toBeNull();

    Object.defineProperty(window, "scrollY", { value: 240, configurable: true });
    act(() => {
      window.dispatchEvent(new Event("scroll"));
    });

    expect(scrollBus.scroll).toBe(240);
  });

  it("uses native scroll without instantiating Lenis on / when coarse pointer or reduced motion matches", async () => {
    coarsePointer = true;

    await act(async () => {
      root.render(
        <SmoothScrollProvider>
          <div>Home</div>
        </SmoothScrollProvider>,
      );
      await Promise.resolve();
    });

    expect(window.__lenis).toBeNull();
  });

  it("loads Lenis on desktop /, sleeps when idle, and wakes on wheel or scrollToTarget", async () => {
    await act(async () => {
      root.render(
        <SmoothScrollProvider>
          <div id="work">Work</div>
        </SmoothScrollProvider>,
      );
    });

    await vi.waitFor(() => {
      expect(window.__lenis).toBeTruthy();
    });

    // Drain the initial pathname sync RAF (not the Lenis ticker)
    const initialCount = rafQueue.length;
    for (let i = 0; i < initialCount; i++) {
      const next = rafQueue.shift();
      next?.cb(16);
    }

    // No idle ticker frame should be scheduled at rest
    expect(rafQueue).toHaveLength(0);

    // Wheel event wakes the on-demand loop
    act(() => {
      window.dispatchEvent(new WheelEvent("wheel", { deltaY: 100 }));
    });
    expect(rafQueue.length).toBeGreaterThan(0);

    // Advance frames until Lenis lerp + velocity decay settle below the idle threshold
    let frameTime = 16;
    let safety = 0;
    while (rafQueue.length > 0 && safety < 200) {
      const next = rafQueue.shift();
      frameTime += 16;
      next?.cb(frameTime);
      safety += 1;
    }

    expect(rafQueue).toHaveLength(0);
    expect(scrollBus.velocity).toBe(0);

    // scrollToTarget wakes the loop again
    act(() => {
      scrollToTarget("#work");
    });
    expect(rafQueue.length).toBeGreaterThan(0);
  });
});
