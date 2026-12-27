// @vitest-environment happy-dom
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadLenis, shouldLoadDesktopMotion } from "@/lib/motionLoader";
import {
  scrollToTarget,
  SmoothScrollProvider,
} from "@/components/boreal/SmoothScrollProvider";

let mockPathname = "/";

vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
}));

const SRC_ROOT = path.resolve(process.cwd(), "src");

function resolveLocalModule(
  fromFile: string,
  specifier: string,
): string | null {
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

function moduleSpecifiers(file: string, includeLazyAndTypes: boolean) {
  const source = fs.readFileSync(file, "utf8");
  const sourceFile = ts.createSourceFile(file, source, ts.ScriptTarget.Latest);
  const imports: string[] = [];
  function visit(node: ts.Node) {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      const typeOnly = ts.isImportDeclaration(node)
        ? node.importClause?.isTypeOnly
        : node.isTypeOnly;
      if (
        node.moduleSpecifier &&
        ts.isStringLiteral(node.moduleSpecifier) &&
        (includeLazyAndTypes || !typeOnly)
      )
        imports.push(node.moduleSpecifier.text);
    }
    if (
      includeLazyAndTypes &&
      ts.isCallExpression(node) &&
      node.expression.kind === ts.SyntaxKind.ImportKeyword &&
      node.arguments.length &&
      ts.isStringLiteral(node.arguments[0])
    )
      imports.push(node.arguments[0].text);
    if (includeLazyAndTypes) ts.forEachChild(node, visit);
  }
  ts.forEachChild(sourceFile, visit);
  return imports;
}

function collectImportGraph(
  entries: string[],
  includeLazyAndTypes = false,
): {
  visited: Set<string>;
  externalSpecifiers: Map<string, Set<string>>;
} {
  const visited = new Set<string>();
  const externalSpecifiers = new Map<string, Set<string>>();
  const queue = [...entries];

  while (queue.length > 0) {
    const current = queue.pop()!;
    if (visited.has(current)) continue;
    visited.add(current);

    if (!/\.[cm]?[jt]sx?$/.test(current)) continue;
    for (const specifier of moduleSpecifiers(current, includeLazyAndTypes)) {
      const resolved = resolveLocalModule(current, specifier);
      if (resolved) {
        if (!visited.has(resolved)) {
          queue.push(resolved);
        }
      } else {
        const importers =
          externalSpecifiers.get(specifier) ?? new Set<string>();
        importers.add(path.relative(process.cwd(), current));
        externalSpecifiers.set(specifier, importers);
      }
    }
  }

  return { visited, externalSpecifiers };
}

describe("Production import graph", () => {
  it("keeps components and helpers reachable from the app, including lazy imports", () => {
    const sources = fs
      .readdirSync(SRC_ROOT, { recursive: true, encoding: "utf8" })
      .filter(
        (file) =>
          /\.tsx?$/.test(file) &&
          !file.endsWith(".d.ts") &&
          !file.startsWith("__tests__" + path.sep),
      )
      .map((file) => path.join(SRC_ROOT, file));
    const { visited } = collectImportGraph(
      sources.filter((file) =>
        file.startsWith(path.join(SRC_ROOT, "app") + path.sep),
      ),
      true,
    );
    expect(
      sources
        .filter((file) => !visited.has(file))
        .map((file) => path.relative(SRC_ROOT, file)),
    ).toEqual([]);
  });

  const forbiddenPackages = ["three", "lenis"];

  const entrypoints = [
    "src/app/layout.tsx",
    "src/app/projects/page.tsx",
    "src/app/projects/[slug]/page.tsx",
    "src/app/page.tsx",
  ];

  for (const entry of entrypoints) {
    it(`excludes static Three.js/Lenis imports from ${entry}`, () => {
      const fullPath = path.resolve(process.cwd(), entry);
      const { externalSpecifiers } = collectImportGraph([fullPath]);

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
    expect(await loadLenis()).toBeNull();

    reducedMotion = false;
    coarsePointer = true;
    expect(shouldLoadDesktopMotion()).toBe(false);
    expect(await loadLenis()).toBeNull();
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
    // happy-dom may expose the window proxy as an element to Lenis.
    Object.defineProperty(window, "scrollHeight", {
      value: 2400,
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

    const scroll = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    scrollToTarget(240, { offset: -16, immediate: true });
    expect(scroll).toHaveBeenCalledWith({ top: 224, behavior: "auto" });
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

    expect(Number.isFinite(window.__lenis?.limit)).toBe(true);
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
    expect(window.__lenis?.isScrolling).toBeFalsy();

    // scrollToTarget wakes the loop again
    act(() => {
      scrollToTarget("#work");
    });
    expect(rafQueue.length).toBeGreaterThan(0);
  });
});
