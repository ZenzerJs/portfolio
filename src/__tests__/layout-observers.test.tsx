// @vitest-environment happy-dom
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { BorealAtmosphereProvider } from "@/components/boreal/BorealAtmosphereContext";
import { BorealHeroStage } from "@/components/boreal/BorealHeroStage";
import {
  EditorialReveal,
  StaggerGrid,
} from "@/components/boreal/EditorialMotion";
import { SmoothScrollProvider } from "@/components/boreal/SmoothScrollProvider";
import { ExperienceList } from "@/components/experience/ExperienceList";
import { ContactSection } from "@/components/layout/ContactSection";
import { SidebarNav } from "@/components/layout/SidebarNav";
import { SkillChipsMotion } from "@/components/SkillChipsMotion";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { experiences, navSections } from "@/data/portfolio";
import { observeRevealOnce } from "@/lib/revealObserver";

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

vi.mock("lenis", () => {
  return {
    default: class MockLenis {
      scroll = 0;
      velocity = 0;
      on = vi.fn();
      raf = vi.fn();
      resize = vi.fn();
      destroy = vi.fn();
      stop = vi.fn();
      start = vi.fn();
      scrollTo = vi.fn();
    },
  };
});

interface MockIOInstance {
  callback: IntersectionObserverCallback;
  options?: IntersectionObserverInit;
  observed: Set<Element>;
  disconnected: boolean;
}

interface MockROInstance {
  callback: ResizeObserverCallback;
  observed: Set<Element>;
  disconnected: boolean;
}

function createMock2dContext() {
  return {
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    fillStyle: "",
  };
}

function makeRect(top: number, height: number, left = 0, width = 1200): DOMRect {
  return {
    x: left,
    y: top,
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
    toJSON: () => ({}),
  };
}

describe("Observers and cached hero bounds", () => {
  let container: HTMLDivElement;
  let root: Root;
  let reducedMotion = false;
  let finePointer = true;
  let rafQueue: Array<{ id: number; cb: FrameRequestCallback }>;
  let nextRafId: number;
  let ioInstances: MockIOInstance[];
  let roInstances: MockROInstance[];
  const originalIO = globalThis.IntersectionObserver;
  const originalRO = globalThis.ResizeObserver;

  function flushRafPass() {
    const batch = rafQueue.splice(0, rafQueue.length);
    for (const item of batch) {
      item.cb(performance.now());
    }
  }

  beforeEach(() => {
    (
      globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }
    ).IS_REACT_ACT_ENVIRONMENT = true;
    reducedMotion = false;
    finePointer = true;
    rafQueue = [];
    nextRafId = 1;
    ioInstances = [];
    roInstances = [];

    vi.spyOn(window, "matchMedia").mockImplementation((query: string) => ({
      matches: query.includes("prefers-reduced-motion")
        ? reducedMotion
        : query.includes("pointer: fine")
          ? finePointer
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

    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
      (contextId: string) => {
        if (contextId === "2d") {
          return createMock2dContext() as unknown as CanvasRenderingContext2D;
        }
        return null;
      },
    );

    class MockIntersectionObserver implements IntersectionObserver {
      readonly root = null;
      readonly rootMargin: string;
      readonly thresholds = [0];
      private record: MockIOInstance;

      constructor(
        callback: IntersectionObserverCallback,
        options?: IntersectionObserverInit,
      ) {
        this.rootMargin = options?.rootMargin ?? "0px";
        this.record = {
          callback,
          options,
          observed: new Set(),
          disconnected: false,
        };
        ioInstances.push(this.record);
      }

      observe(target: Element) {
        this.record.observed.add(target);
      }

      unobserve(target: Element) {
        this.record.observed.delete(target);
      }

      disconnect() {
        this.record.disconnected = true;
        this.record.observed.clear();
      }

      takeRecords(): IntersectionObserverEntry[] {
        return [];
      }
    }

    class MockResizeObserver implements ResizeObserver {
      private record: MockROInstance;

      constructor(callback: ResizeObserverCallback) {
        this.record = {
          callback,
          observed: new Set(),
          disconnected: false,
        };
        roInstances.push(this.record);
      }

      observe(target: Element) {
        this.record.observed.add(target);
      }

      unobserve(target: Element) {
        this.record.observed.delete(target);
      }

      disconnect() {
        this.record.disconnected = true;
        this.record.observed.clear();
      }
    }

    globalThis.IntersectionObserver =
      MockIntersectionObserver as unknown as typeof IntersectionObserver;
    globalThis.ResizeObserver =
      MockResizeObserver as unknown as typeof ResizeObserver;

    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
    ScrollTrigger.getAll().forEach((st) => st.kill());
    globalThis.IntersectionObserver = originalIO;
    globalThis.ResizeObserver = originalRO;
    vi.restoreAllMocks();
  });

  it("BorealHeroStage runs zero getBoundingClientRect() calls during pointermove while updating quickTo targets and resetting on pointerleave", async () => {
    const { loadGsapMotion } = await import("@/lib/motionLoader");
    await loadGsapMotion();
    const quickToCalls: Array<{
      target: unknown;
      prop: string;
      values: number[];
    }> = [];
    vi.spyOn(gsap, "quickTo").mockImplementation((target, prop) => {
      const entry = { target, prop: String(prop), values: [] as number[] };
      quickToCalls.push(entry);
      const fn = ((value: number) => {
        entry.values.push(value);
        return {} as gsap.core.Tween;
      }) as gsap.QuickToFunc;
      return fn;
    });

    const stageRectSpy = vi.fn(() => makeRect(0, 800, 100, 1000));

    await act(async () => {
      root.render(
        <BorealHeroStage
          id="top"
          aurora="balanced"
          auroraStrength={60}
          snow="flurry"
          stoked={false}
          onStokeCabin={vi.fn()}
        >
          <h1 data-hero-line>Jayden Saha</h1>
        </BorealHeroStage>,
      );
    });

    const stageEl = container.querySelector("section#top") as HTMLElement;
    expect(stageEl).not.toBeNull();
    stageEl.getBoundingClientRect = stageRectSpy;

    // Trigger the deferred frame pass to cache initial stage bounds.
    act(() => {
      flushRafPass();
    });

    expect(stageRectSpy.mock.calls.length).toBeGreaterThanOrEqual(1);
    expect(quickToCalls.length).toBeGreaterThan(0);

    stageRectSpy.mockClear();

    // Simulate rapid desktop pointer movement across the hero stage.
    for (let i = 0; i < 20; i++) {
      stageEl.dispatchEvent(
        new PointerEvent("pointermove", {
          clientX: 100 + i * 50,
          clientY: 100 + i * 30,
          bubbles: true,
        }),
      );
    }

    // Zero getBoundingClientRect calls during pointermove.
    expect(stageRectSpy).not.toHaveBeenCalled();

    // Every quickTo target received updates.
    for (const entry of quickToCalls) {
      expect(entry.values.length).toBe(20);
    }

    // pointerleave resets all targets back to 0 without layout reads.
    stageEl.dispatchEvent(new PointerEvent("pointerleave"));
    expect(stageRectSpy).not.toHaveBeenCalled();
    for (const entry of quickToCalls) {
      expect(entry.values[entry.values.length - 1]).toBe(0);
    }
  });

  it("one-shot reveal components perform zero synchronous getBoundingClientRect() calls on mount", () => {
    const rectSpy = vi.spyOn(Element.prototype, "getBoundingClientRect");

    act(() => {
      root.render(
        <div>
          <EditorialReveal>
            <p>Editorial copy</p>
          </EditorialReveal>
          <StaggerGrid>
            <div>Card 1</div>
            <div>Card 2</div>
          </StaggerGrid>
          <SectionHeader title="Selected Work" subtitle="Shipped systems" />
          <SkillChipsMotion>
            <div data-skill-column>
              <div data-skill-rule />
              TypeScript
            </div>
          </SkillChipsMotion>
          <ExperienceList experiences={experiences} />
        </div>,
      );
    });

    // EditorialReveal, StaggerGrid, SectionHeader, SkillChipsMotion, and ExperienceList rows
    // must not call getBoundingClientRect synchronously on mount.
    const rowEls = new Set(
      Array.from(container.querySelectorAll("[data-timeline-row]")),
    );
    const headerEl = container.querySelector("header");
    const callsOnRevealTargets = rectSpy.mock.contexts.filter(
      (ctx) => ctx === headerEl || rowEls.has(ctx as Element),
    );
    expect(callsOnRevealTargets).toHaveLength(0);

    // Shared IntersectionObserver pool should observe all reveal targets using 92%–96% root margins.
    const rootMargins = ioInstances.map((inst) => inst.options?.rootMargin);
    expect(rootMargins).toContain("0px 0px -4% 0px");
    expect(rootMargins).toContain("0px 0px -5% 0px");
    expect(rootMargins).toContain("0px 0px -8% 0px");
  });

  it("observeRevealOnce keeps initially visible elements at rest and animates below-fold elements once on scroll", () => {
    const aboveFoldEl = document.createElement("div");
    const belowFoldEl = document.createElement("div");
    const aboveReveal = vi.fn();
    const belowReveal = vi.fn();

    const cleanupAbove = observeRevealOnce(aboveFoldEl, {
      rootMargin: "0px 0px -4% 0px",
      onReveal: aboveReveal,
    });
    const cleanupBelow = observeRevealOnce(belowFoldEl, {
      rootMargin: "0px 0px -4% 0px",
      onReveal: belowReveal,
    });

    const io = ioInstances.find(
      (inst) => inst.options?.rootMargin === "0px 0px -4% 0px",
    );
    expect(io).toBeDefined();

    // Initial observation pass: aboveFoldEl is already visible, belowFoldEl is below the fold.
    io!.callback(
      [
        {
          target: aboveFoldEl,
          isIntersecting: true,
          boundingClientRect: makeRect(100, 120),
          rootBounds: makeRect(0, 864),
          intersectionRect: makeRect(100, 120),
          intersectionRatio: 1,
          time: 0,
        },
        {
          target: belowFoldEl,
          isIntersecting: false,
          boundingClientRect: makeRect(1400, 120),
          rootBounds: makeRect(0, 864),
          intersectionRect: makeRect(0, 0),
          intersectionRatio: 0,
          time: 0,
        },
      ],
      {} as IntersectionObserver,
    );

    expect(aboveReveal).not.toHaveBeenCalled();
    expect(io!.observed.has(aboveFoldEl)).toBe(false);
    expect(belowReveal).not.toHaveBeenCalled();
    expect(io!.observed.has(belowFoldEl)).toBe(true);

    // User scrolls down so belowFoldEl enters the viewport.
    io!.callback(
      [
        {
          target: belowFoldEl,
          isIntersecting: true,
          boundingClientRect: makeRect(700, 120),
          rootBounds: makeRect(0, 864),
          intersectionRect: makeRect(700, 120),
          intersectionRatio: 1,
          time: 16,
        },
      ],
      {} as IntersectionObserver,
    );

    expect(belowReveal).toHaveBeenCalledTimes(1);
    expect(io!.observed.has(belowFoldEl)).toBe(false);
    expect(io!.disconnected).toBe(true);

    cleanupAbove();
    cleanupBelow();
  });

  it("observeRevealOnce disables motion when prefers-reduced-motion: reduce is active", () => {
    reducedMotion = true;
    const el = document.createElement("div");
    const onReveal = vi.fn();

    const cleanup = observeRevealOnce(el, {
      rootMargin: "0px 0px -4% 0px",
      onReveal,
    });

    expect(ioInstances).toHaveLength(0);
    expect(onReveal).not.toHaveBeenCalled();
    cleanup();
  });

  it("ContactSection registers a single ScrollTrigger on cardEl instead of two separate triggers", async () => {
    const { loadGsapMotion } = await import("@/lib/motionLoader");
    await loadGsapMotion();
    const timelineSpy = vi.spyOn(gsap, "timeline");
    const fromToSpy = vi.spyOn(gsap, "fromTo");

    await act(async () => {
      root.render(<ContactSection />);
    });

    // ContactSection should use gsap.timeline with one ScrollTrigger rather than two standalone gsap.fromTo calls.
    expect(fromToSpy).not.toHaveBeenCalled();
    expect(timelineSpy).toHaveBeenCalledTimes(1);
    const triggers = ScrollTrigger.getAll();
    expect(triggers).toHaveLength(1);
  });

  it("SidebarNav and SmoothScrollProvider share one documentElement ResizeObserver and defer initial measurements to one frame pass", () => {
    const scrollHeightGetter = vi.fn(() => 3200);
    Object.defineProperty(document.documentElement, "scrollHeight", {
      configurable: true,
      get: scrollHeightGetter,
    });

    act(() => {
      root.render(
        <SmoothScrollProvider>
          <BorealAtmosphereProvider>
            <SidebarNav />
            <main>
              {navSections.map(({ id }) => (
                <section key={id} id={id}>
                  {id}
                </section>
              ))}
            </main>
          </BorealAtmosphereProvider>
        </SmoothScrollProvider>,
      );
    });

    // Zero synchronous scrollHeight reads on mount.
    expect(scrollHeightGetter).not.toHaveBeenCalled();

    // Only one ResizeObserver should observe document.documentElement across both components.
    const docObservers = roInstances.filter((inst) =>
      inst.observed.has(document.documentElement),
    );
    expect(docObservers).toHaveLength(1);

    // One coalesced animation frame pass runs initial document measurement and reads scrollHeight once.
    act(() => {
      flushRafPass();
    });
    expect(scrollHeightGetter).toHaveBeenCalledTimes(1);

    // Triggering a resize through the shared ResizeObserver coalesces into a single scrollHeight read.
    act(() => {
      docObservers[0].callback([], {} as ResizeObserver);
      flushRafPass();
    });
    expect(scrollHeightGetter).toHaveBeenCalledTimes(2);
  });
});
