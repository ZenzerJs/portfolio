// @vitest-environment happy-dom
import fs from "node:fs";
import path from "node:path";
import { act, Profiler, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  BorealAtmosphereProvider,
  useBorealAtmosphereActions,
  useBorealAtmosphereState,
} from "@/components/boreal/BorealAtmosphereContext";
import { BorealBackdropCanvas } from "@/components/boreal/BorealBackdropCanvas";
import { CabinHorizonSvg } from "@/components/boreal/CabinHorizonSvg";
import { ProjectAtmosphereSync } from "@/components/boreal/ProjectAtmosphereSync";
import { ProjectCard } from "@/components/ProjectCard";
import { projects } from "@/content/projects";
import nextConfig from "../../next.config";
import vercelConfig from "../../vercel.json";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    transitionTypes: _transitionTypes,
    ...rest
  }: {
    href: string;
    children?: ReactNode;
    transitionTypes?: string[];
    [key: string]: unknown;
  }) => {
    void _transitionTypes;
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  },
}));

vi.mock("@/components/ProjectVisual", () => ({
  ProjectVisual: () => <div data-testid="project-visual" />,
}));

function createMock2dContext() {
  const gradient = { addColorStop: vi.fn() };
  return {
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    createLinearGradient: vi.fn(() => gradient),
    createRadialGradient: vi.fn(() => gradient),
    fillRect: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
    globalAlpha: 1,
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    lineCap: "round",
  };
}

describe("BorealAtmosphereContext split & static SVG layers", () => {
  let container: HTMLDivElement;
  let root: Root;
  let reducedMotion = false;
  let mock2dCtx: ReturnType<typeof createMock2dContext>;

  beforeEach(() => {
    (globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    reducedMotion = false;
    mock2dCtx = createMock2dContext();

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

    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
      (contextId: string) => {
        if (contextId === "2d") {
          return mock2dCtx as unknown as CanvasRenderingContext2D;
        }
        return null;
      },
    );

    vi.spyOn(window, "requestAnimationFrame").mockImplementation(() => 1);
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});

    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
    vi.restoreAllMocks();
  });

  it("does not re-render ProjectCard, ProjectAtmosphereSync, or BorealBackdropCanvas when setAuroraStrength fires", () => {
    const projectCardRenders = vi.fn();
    const syncRenders = vi.fn();
    const backdropRenders = vi.fn();
    const stateValues: number[] = [];

    let triggerStrength: ((value: number) => void) | null = null;

    function StrengthController() {
      const { setAuroraStrength } = useBorealAtmosphereActions();
      triggerStrength = setAuroraStrength;
      return null;
    }

    function StateObserver() {
      const { auroraStrength } = useBorealAtmosphereState();
      stateValues.push(auroraStrength);
      return <span data-testid="strength">{auroraStrength}</span>;
    }

    const sampleProject = projects[0];

    act(() => {
      root.render(
        <BorealAtmosphereProvider>
          <StrengthController />
          <StateObserver />
          <Profiler id="project-card" onRender={projectCardRenders}>
            <ProjectCard project={sampleProject} techTags={null} />
          </Profiler>
          <Profiler id="atmosphere-sync" onRender={syncRenders}>
            <ProjectAtmosphereSync slug={sampleProject.slug} />
          </Profiler>
          <Profiler id="backdrop-canvas" onRender={backdropRenders}>
            <BorealBackdropCanvas />
          </Profiler>
        </BorealAtmosphereProvider>,
      );
    });

    expect(projectCardRenders).toHaveBeenCalledTimes(1);
    expect(syncRenders).toHaveBeenCalledTimes(1);
    expect(backdropRenders).toHaveBeenCalledTimes(1);
    expect(stateValues).toEqual([60]);

    act(() => {
      triggerStrength?.(25);
    });
    act(() => {
      triggerStrength?.(90);
    });

    expect(stateValues).toEqual([60, 25, 90]);
    expect(projectCardRenders).toHaveBeenCalledTimes(1);
    expect(syncRenders).toHaveBeenCalledTimes(1);
    expect(backdropRenders).toHaveBeenCalledTimes(1);
  });

  it("still triggers a static canvas redraw in BorealBackdropCanvas under prefers-reduced-motion: reduce without re-rendering", () => {
    reducedMotion = true;
    const backdropRenders = vi.fn();
    let triggerStrength: ((value: number) => void) | null = null;

    function StrengthController() {
      const { setAuroraStrength } = useBorealAtmosphereActions();
      triggerStrength = setAuroraStrength;
      return null;
    }

    act(() => {
      root.render(
        <BorealAtmosphereProvider>
          <StrengthController />
          <Profiler id="backdrop-canvas" onRender={backdropRenders}>
            <BorealBackdropCanvas />
          </Profiler>
        </BorealAtmosphereProvider>,
      );
    });

    expect(backdropRenders).toHaveBeenCalledTimes(1);
    const initialDrawCount = mock2dCtx.fillRect.mock.calls.length;
    expect(initialDrawCount).toBeGreaterThan(0);

    act(() => {
      triggerStrength?.(95);
    });

    expect(backdropRenders).toHaveBeenCalledTimes(1);
    expect(mock2dCtx.fillRect.mock.calls.length).toBeGreaterThan(
      initialDrawCount,
    );
  });

  it("renders CabinHorizonSvg with minimal inline <path> nodes and five static SVG <img> layers", () => {
    act(() => {
      root.render(
        <CabinHorizonSvg aurora="balanced" auroraStrength={60} stoked={false} />,
      );
    });

    const inlinePaths = container.querySelectorAll("svg path");
    expect(inlinePaths.length).toBeGreaterThan(0);
    expect(inlinePaths.length).toBeLessThan(15);

    const imgs = Array.from(container.querySelectorAll("img"));
    expect(imgs).toHaveLength(5);
    expect(imgs.map((img) => img.getAttribute("src"))).toEqual([
      "/boreal/far-mountains.svg",
      "/boreal/mid-forest-trees.svg",
      "/boreal/cabin-clearing.svg",
      "/boreal/foreground-left.svg",
      "/boreal/foreground-right.svg",
    ]);
    for (const img of imgs) {
      expect(img.getAttribute("aria-hidden")).toBe("true");
    }
  });

  it("keeps public/boreal/*.svg assets in sync with the deterministic generator and within size/path budgets", async () => {
    const { buildBorealSvgs } = await import(
      "../../scripts/generate-boreal-svgs.mjs"
    );
    const expectedFiles = buildBorealSvgs() as Record<string, string>;

    for (const [filename, expectedContent] of Object.entries(expectedFiles)) {
      const filePath = path.join(process.cwd(), "public", "boreal", filename);
      expect(fs.existsSync(filePath), `Missing ${filePath}`).toBe(true);
      const actualContent = fs.readFileSync(filePath, "utf8");
      expect(actualContent).toBe(expectedContent);
      expect(actualContent).toContain('viewBox="0 0 1440 420"');
      expect(actualContent).toContain('preserveAspectRatio="xMaxYMax slice"');
    }

    const midForestSvg = fs.readFileSync(
      path.join(process.cwd(), "public", "boreal", "mid-forest-trees.svg"),
      "utf8",
    );
    const midForestPathCount = (midForestSvg.match(/<path\b/g) ?? []).length;
    expect(Buffer.byteLength(midForestSvg, "utf8")).toBeLessThan(35 * 1024);
    expect(midForestPathCount).toBeLessThan(20);
  });

  it("revalidates stable SVG URLs in both Next.js and Vercel", async () => {
    const svgCacheHeader = {
      key: "Cache-Control",
      value: "public, max-age=0, must-revalidate",
    };
    expect(await nextConfig.headers?.()).toContainEqual({
      source: "/:path(.*\\.svg)",
      headers: [svgCacheHeader],
    });
    expect(vercelConfig.headers).toContainEqual({
      source: "/:path*.svg",
      headers: [svgCacheHeader],
    });
  });

  it("omits priority on below-the-fold FeaturedProjects", () => {
    const featuredProjectsSource = fs.readFileSync(
      path.join(process.cwd(), "src", "components", "FeaturedProjects.tsx"),
      "utf8",
    );
    expect(featuredProjectsSource).not.toMatch(/\bpriority\b/);
    expect(featuredProjectsSource).not.toMatch(/\bfetchPriority\b/);
  });
});
