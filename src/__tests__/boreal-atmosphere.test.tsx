// @vitest-environment happy-dom
import { act, Profiler, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  BorealAtmosphereProvider,
  useBorealAtmosphereActions,
} from "@/components/boreal/BorealAtmosphereContext";
import { ProjectSky } from "@/components/winter/ProjectSky";
import { Hero } from "@/components/hero/Hero";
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

describe("BorealAtmosphereContext split and winter scenes", () => {
  let container: HTMLDivElement;
  let root: Root;
  let reducedMotion = false;

  beforeEach(() => {
    (
      globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }
    ).IS_REACT_ACT_ENVIRONMENT = true;
    reducedMotion = false;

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

  it("cycles the actual sky without re-rendering project cards", () => {
    const renders = vi.fn();
    function Controls() {
      const { cycleAurora } = useBorealAtmosphereActions();
      return <button onClick={cycleAurora}>Cycle</button>;
    }
    act(() =>
      root.render(
        <BorealAtmosphereProvider>
          <Controls />
          <ProjectSky />
          <Profiler id="card" onRender={renders}>
            <ProjectCard project={projects[0]} techTags={null} />
          </Profiler>
        </BorealAtmosphereProvider>,
      ),
    );
    const sky = container.querySelector<HTMLElement>(".project-sky")!;
    expect(sky.dataset.aurora).toBe("balanced");
    for (const mode of ["vivid", "quiet", "balanced"]) {
      act(() => container.querySelector("button")!.click());
      expect(sky.dataset.aurora).toBe(mode);
    }
    expect(renders).toHaveBeenCalledTimes(1);
  });

  it("respects system reduced motion across the current hero and project sky", () => {
    reducedMotion = true;
    act(() =>
      root.render(
        <BorealAtmosphereProvider>
          <Hero />
          <ProjectSky />
        </BorealAtmosphereProvider>,
      ),
    );
    for (const selector of [".winter", ".project-sky"])
      expect(
        container.querySelector<HTMLElement>(selector)?.dataset.paused,
      ).toBe("true");
    expect(container.querySelector(".scene-controls")?.textContent).toContain(
      "Reduced motion",
    );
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
});
