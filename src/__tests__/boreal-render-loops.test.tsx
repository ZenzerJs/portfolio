// @vitest-environment happy-dom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  BorealAtmosphereProvider,
  useBorealAtmosphereActions,
} from "@/components/boreal/BorealAtmosphereContext";
import {
  BorealBackdropCanvas,
  DIMMED_FRAG_SHADER,
  DIMMED_HERO_EXIT_THRESHOLD,
  DIMMED_MIN_FRAME_INTERVAL_MS,
  FRAG_SHADER,
  MIN_FRAME_INTERVAL_MS,
} from "@/components/boreal/BorealBackdropCanvas";
import {
  BorealHeroStage,
  HERO_SNOW_FADE_CUTOFF,
  HERO_SNOW_MIN_FRAME_INTERVAL_MS,
} from "@/components/boreal/BorealHeroStage";
import { scrollBus } from "@/components/boreal/SmoothScrollProvider";

let mockPathname = "/";

vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
}));

vi.mock("@/lib/motionLoader", () => ({
  loadGsapMotion: vi.fn().mockResolvedValue(null),
  loadLenis: vi.fn().mockResolvedValue(null),
  shouldLoadDesktopMotion: vi.fn(() => false),
  getLoadedScrollTrigger: vi.fn(() => null),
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

function createMockWebGLContext() {
  const compiledSources: string[] = [];
  let nextId = 1;
  const ctx = {
    VERTEX_SHADER: 0x8b31,
    FRAGMENT_SHADER: 0x8b30,
    COMPILE_STATUS: 0x8b81,
    LINK_STATUS: 0x8b82,
    ARRAY_BUFFER: 0x8892,
    STATIC_DRAW: 0x88e4,
    FLOAT: 0x1406,
    TRIANGLES: 0x0004,
    isContextLost: vi.fn(() => false),
    createShader: vi.fn(() => ({ id: nextId++ })),
    shaderSource: vi.fn((_shader: unknown, source: string) => {
      compiledSources.push(source);
    }),
    compileShader: vi.fn(),
    getShaderParameter: vi.fn(() => true),
    deleteShader: vi.fn(),
    createProgram: vi.fn(() => ({ id: nextId++ })),
    attachShader: vi.fn(),
    bindAttribLocation: vi.fn(),
    linkProgram: vi.fn(),
    getProgramParameter: vi.fn(() => true),
    deleteProgram: vi.fn(),
    createBuffer: vi.fn(() => ({ id: nextId++ })),
    bindBuffer: vi.fn(),
    bufferData: vi.fn(),
    deleteBuffer: vi.fn(),
    enableVertexAttribArray: vi.fn(),
    vertexAttribPointer: vi.fn(),
    getUniformLocation: vi.fn((_program: unknown, name: string) => ({ name })),
    viewport: vi.fn(),
    useProgram: vi.fn(),
    uniform1f: vi.fn(),
    uniform2f: vi.fn(),
    uniform3f: vi.fn(),
    drawArrays: vi.fn(),
    compiledSources,
  };
  return ctx;
}

describe("BorealHeroStage and BorealBackdropCanvas idle render-loop controls", () => {
  let container: HTMLDivElement;
  let root: Root;
  let reducedMotion = false;
  let docHidden = false;
  let mock2dCtx: ReturnType<typeof createMock2dContext>;
  let mockGlCtx: ReturnType<typeof createMockWebGLContext> | null;
  let getContextSpy: ReturnType<typeof vi.spyOn>;
  let rafQueue: Map<number, FrameRequestCallback>;
  let nextRafId: number;
  let cancelRafSpy: ReturnType<typeof vi.spyOn>;
  let ioCallback: IntersectionObserverCallback | null;
  let ioDisconnectSpy: ReturnType<typeof vi.fn>;
  let roCallback: ResizeObserverCallback | null;
  let roDisconnectSpy: ReturnType<typeof vi.fn>;
  let originalIO: typeof IntersectionObserver;
  let originalRO: typeof ResizeObserver;
  let originalHiddenDesc: PropertyDescriptor | undefined;

  const stepRaf = (now: number) => {
    const entries = Array.from(rafQueue.entries());
    rafQueue.clear();
    for (const [, cb] of entries) {
      cb(now);
    }
  };

  beforeEach(() => {
    (
      globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }
    ).IS_REACT_ACT_ENVIRONMENT = true;
    mockPathname = "/";
    reducedMotion = false;
    docHidden = false;
    scrollBus.scroll = 0;
    scrollBus.progress = 0;
    scrollBus.velocity = 0;
    scrollBus.heroProgress = 0;

    mock2dCtx = createMock2dContext();
    mockGlCtx = null;
    rafQueue = new Map();
    nextRafId = 1;
    ioCallback = null;
    ioDisconnectSpy = vi.fn();
    roCallback = null;
    roDisconnectSpy = vi.fn();

    originalHiddenDesc = Object.getOwnPropertyDescriptor(document, "hidden");
    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => docHidden,
    });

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

    getContextSpy = vi
      .spyOn(HTMLCanvasElement.prototype, "getContext")
      .mockImplementation((contextId: string) => {
        if (contextId === "2d") {
          return mock2dCtx as unknown as CanvasRenderingContext2D;
        }
        if (contextId === "webgl") {
          return mockGlCtx as unknown as WebGLRenderingContext | null;
        }
        return null;
      });

    vi.spyOn(window, "requestAnimationFrame").mockImplementation(
      (cb: FrameRequestCallback) => {
        const id = nextRafId++;
        rafQueue.set(id, cb);
        return id;
      },
    );
    cancelRafSpy = vi
      .spyOn(window, "cancelAnimationFrame")
      .mockImplementation((id: number) => {
        rafQueue.delete(id);
      });

    originalIO = globalThis.IntersectionObserver;
    originalRO = globalThis.ResizeObserver;

    class MockIntersectionObserver {
      constructor(cb: IntersectionObserverCallback) {
        ioCallback = cb;
      }
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = ioDisconnectSpy;
    }

    class MockResizeObserver {
      constructor(cb: ResizeObserverCallback) {
        roCallback = cb;
      }
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = roDisconnectSpy;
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
    globalThis.IntersectionObserver = originalIO;
    globalThis.ResizeObserver = originalRO;
    if (originalHiddenDesc) {
      Object.defineProperty(document, "hidden", originalHiddenDesc);
    } else {
      delete (document as unknown as Record<string, unknown>).hidden;
    }
    vi.restoreAllMocks();
  });

  it("BorealHeroStage throttles foreground snow to 30fps, pauses when faded/offscreen/hidden/still, resumes on scroll back, and cleans up on unmount", () => {
    act(() => {
      root.render(
        <BorealHeroStage
          id="top"
          aurora="balanced"
          auroraStrength={60}
          snow="flurry"
          stoked={false}
          onStokeCabin={vi.fn()}
        >
          <h1>Hero</h1>
        </BorealHeroStage>,
      );
    });

    // Trigger ResizeObserver so canvas gets non-zero dimensions and starts loop
    act(() => {
      roCallback?.(
        [
          {
            contentRect: { width: 1200, height: 360 } as DOMRectReadOnly,
          } as ResizeObserverEntry,
        ],
        {} as ResizeObserver,
      );
    });

    expect(rafQueue.size).toBe(1);

    // First active frame draws all 10 flakes
    stepRaf(100);
    expect(mock2dCtx.clearRect).toHaveBeenCalledTimes(1);
    expect(mock2dCtx.fill).toHaveBeenCalledTimes(10);
    expect(rafQueue.size).toBe(1);

    // Within 33.3ms throttle window, no redraw occurs
    stepRaf(100 + HERO_SNOW_MIN_FRAME_INTERVAL_MS / 2);
    expect(mock2dCtx.clearRect).toHaveBeenCalledTimes(1);
    expect(mock2dCtx.fill).toHaveBeenCalledTimes(10);
    expect(rafQueue.size).toBe(1);

    // After throttle interval, next frame draws
    stepRaf(100 + HERO_SNOW_MIN_FRAME_INTERVAL_MS + 2);
    expect(mock2dCtx.clearRect).toHaveBeenCalledTimes(2);
    expect(mock2dCtx.fill).toHaveBeenCalledTimes(20);

    // Once flakes fade out (heroProgress >= 0.94), loop clears once and stops scheduling RAF
    scrollBus.heroProgress = HERO_SNOW_FADE_CUTOFF;
    stepRaf(200);
    expect(mock2dCtx.clearRect).toHaveBeenCalledTimes(3);
    expect(rafQueue.size).toBe(0);

    // Scrolling back up resumes the RAF loop
    scrollBus.heroProgress = 0.2;
    window.dispatchEvent(new Event("scroll"));
    expect(rafQueue.size).toBe(1);

    // Scrolling hero out of view via IntersectionObserver stops RAF
    ioCallback?.(
      [{ isIntersecting: false } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    );
    expect(rafQueue.size).toBe(0);

    // Returning to view resumes RAF
    ioCallback?.(
      [{ isIntersecting: true } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    );
    expect(rafQueue.size).toBe(1);

    // Document hidden pauses RAF; visible resumes RAF
    docHidden = true;
    document.dispatchEvent(new Event("visibilitychange"));
    expect(rafQueue.size).toBe(0);

    docHidden = false;
    document.dispatchEvent(new Event("visibilitychange"));
    expect(rafQueue.size).toBe(1);

    // Still snow stops RAF
    act(() => {
      root.render(
        <BorealHeroStage
          id="top"
          aurora="balanced"
          auroraStrength={60}
          snow="still"
          stoked={false}
          onStokeCabin={vi.fn()}
        >
          <h1>Hero</h1>
        </BorealHeroStage>,
      );
    });
    expect(rafQueue.size).toBe(0);

    // Resume snow then unmount to verify full cleanup
    act(() => {
      root.render(
        <BorealHeroStage
          id="top"
          aurora="balanced"
          auroraStrength={60}
          snow="flurry"
          stoked={false}
          onStokeCabin={vi.fn()}
        >
          <h1>Hero</h1>
        </BorealHeroStage>,
      );
    });
    expect(rafQueue.size).toBe(1);

    const cancelCallsBeforeUnmount = cancelRafSpy.mock.calls.length;
    act(() => {
      root.unmount();
    });
    expect(cancelRafSpy.mock.calls.length).toBeGreaterThan(
      cancelCallsBeforeUnmount,
    );
    expect(ioDisconnectSpy).toHaveBeenCalled();
    expect(roDisconnectSpy).toHaveBeenCalled();
    expect(rafQueue.size).toBe(0);
  });

  it("keeps the aurora animated without snow, but stops RAF on pause or a hidden tab", () => {
    mockGlCtx = createMockWebGLContext();
    // At this scroll position flakes use circles, so compare the count
    // before/after switching snow off to exclude the remaining star arcs.
    scrollBus.heroProgress = 0.9;

    function Controls() {
      const { toggleSnow, toggleMotionPaused, setAuroraStrength } =
        useBorealAtmosphereActions();
      return (
        <>
          <button type="button" id="snow" onClick={toggleSnow}>Snow</button>
          <button type="button" id="motion" onClick={toggleMotionPaused}>Motion</button>
          <button type="button" id="strength" onClick={() => setAuroraStrength(85)}>Strength</button>
        </>
      );
    }

    act(() => {
      root.render(
        <BorealAtmosphereProvider>
          <Controls />
          <BorealBackdropCanvas />
        </BorealAtmosphereProvider>,
      );
    });
    const click = (id: string) => {
      act(() => container.querySelector<HTMLButtonElement>(`#${id}`)!.click());
    };

    expect(rafQueue.size).toBe(1);
    stepRaf(100);
    const circlesWithFlakes = mock2dCtx.arc.mock.calls.length;
    const drawCountWithFlakes = mockGlCtx.drawArrays.mock.calls.length;

    click("snow");
    expect(rafQueue.size).toBe(1);
    mock2dCtx.arc.mockClear();
    stepRaf(150);
    expect(mockGlCtx.drawArrays.mock.calls.length).toBeGreaterThan(drawCountWithFlakes);
    expect(mock2dCtx.arc.mock.calls.length).toBeLessThan(circlesWithFlakes);

    const currentDrawCount = mockGlCtx.drawArrays.mock.calls.length;
    stepRaf(200);
    expect(mockGlCtx.drawArrays.mock.calls.length).toBe(currentDrawCount + 1);

    click("motion");
    expect(rafQueue.size).toBe(0);
    const pausedDrawCount = mockGlCtx.drawArrays.mock.calls.length;
    click("strength");
    expect(rafQueue.size).toBe(0);
    expect(mockGlCtx.drawArrays.mock.calls.length).toBe(pausedDrawCount + 1);

    const drawsBeforeResize = mockGlCtx.drawArrays.mock.calls.length;
    window.dispatchEvent(new Event("resize"));
    expect(rafQueue.size).toBe(0);
    expect(mockGlCtx.drawArrays.mock.calls.length).toBe(drawsBeforeResize + 1);

    click("motion");
    expect(rafQueue.size).toBe(1);

    docHidden = true;
    document.dispatchEvent(new Event("visibilitychange"));
    expect(rafQueue.size).toBe(0);

    docHidden = false;
    document.dispatchEvent(new Event("visibilitychange"));
    expect(rafQueue.size).toBe(1);
  });

  it("BorealBackdropCanvas uses DIMMED_FRAG_SHADER and DIMMED_TARGET_FPS on dimmed routes and cleans up WebGL resources on unmount", () => {
    mockPathname = "/projects";
    mockGlCtx = createMockWebGLContext();

    act(() => {
      root.render(
        <BorealAtmosphereProvider>
          <BorealBackdropCanvas />
        </BorealAtmosphereProvider>,
      );
    });

    // Dimmed route compiles DIMMED_FRAG_SHADER (2 octaves) rather than full FRAG_SHADER
    expect(mockGlCtx.compiledSources).toContain(DIMMED_FRAG_SHADER);
    expect(mockGlCtx.compiledSources).not.toContain(FRAG_SHADER);
    expect(rafQueue.size).toBe(1);

    // First frame draws immediately
    stepRaf(100);
    expect(mockGlCtx.drawArrays).toHaveBeenCalledTimes(1);

    // At 33ms (home 30fps interval), dimmed route skips draw because interval is ~83.3ms (12fps)
    stepRaf(135);
    expect(mockGlCtx.drawArrays).toHaveBeenCalledTimes(1);

    // After DIMMED_MIN_FRAME_INTERVAL_MS, dimmed route draws next frame
    stepRaf(100 + DIMMED_MIN_FRAME_INTERVAL_MS + 2);
    expect(mockGlCtx.drawArrays).toHaveBeenCalledTimes(2);

    // Unmount cleans up RAF and WebGL buffer/program
    act(() => {
      root.unmount();
    });
    expect(rafQueue.size).toBe(0);
    expect(mockGlCtx.deleteBuffer).toHaveBeenCalledTimes(1);
    expect(mockGlCtx.deleteProgram).toHaveBeenCalledTimes(1);
  });

  it("requests WebGL with powerPreference low-power on home and non-home routes", () => {
    mockPathname = "/";
    mockGlCtx = createMockWebGLContext();

    act(() => {
      root.render(
        <BorealAtmosphereProvider>
          <BorealBackdropCanvas />
        </BorealAtmosphereProvider>,
      );
    });

    const homeWebglCalls = getContextSpy.mock.calls.filter(
      (call: unknown[]) => call[0] === "webgl",
    );
    expect(homeWebglCalls).toHaveLength(1);
    expect(homeWebglCalls[0][1]).toMatchObject({
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
    });

    act(() => {
      root.unmount();
    });
    root = createRoot(container);
    getContextSpy.mockClear();

    mockPathname = "/projects";
    mockGlCtx = createMockWebGLContext();

    act(() => {
      root.render(
        <BorealAtmosphereProvider>
          <BorealBackdropCanvas />
        </BorealAtmosphereProvider>,
      );
    });

    const projectsWebglCalls = getContextSpy.mock.calls.filter(
      (call: unknown[]) => call[0] === "webgl",
    );
    expect(projectsWebglCalls).toHaveLength(1);
    expect(projectsWebglCalls[0][1]).toMatchObject({
      powerPreference: "low-power",
    });
  });

  it("switches between FRAG_SHADER at 30fps in the homepage hero and DIMMED_FRAG_SHADER at 12fps below the hero with hysteresis", () => {
    mockPathname = "/";
    scrollBus.heroProgress = 0;
    mockGlCtx = createMockWebGLContext();

    act(() => {
      root.render(
        <BorealAtmosphereProvider>
          <BorealBackdropCanvas />
        </BorealAtmosphereProvider>,
      );
    });

    // Inside the hero, only the full shader is compiled
    expect(mockGlCtx.compiledSources).toContain(FRAG_SHADER);
    expect(mockGlCtx.compiledSources).not.toContain(DIMMED_FRAG_SHADER);

    // First frame draws with the full program
    stepRaf(100);
    expect(mockGlCtx.drawArrays).toHaveBeenCalledTimes(1);
    const fullProgram = mockGlCtx.useProgram.mock.calls[0][0];

    // At 30fps interval (~35ms), hero draws next frame
    stepRaf(100 + MIN_FRAME_INTERVAL_MS + 2);
    expect(mockGlCtx.drawArrays).toHaveBeenCalledTimes(2);
    expect(mockGlCtx.useProgram).toHaveBeenLastCalledWith(fullProgram);

    // Scroll below hero (heroProgress = 1): skips at 30fps interval, then compiles & draws DIMMED_FRAG_SHADER at 12fps
    scrollBus.heroProgress = 1;
    const tBelowHeroStart = 100 + MIN_FRAME_INTERVAL_MS + 2;
    stepRaf(tBelowHeroStart + MIN_FRAME_INTERVAL_MS + 2);
    expect(mockGlCtx.drawArrays).toHaveBeenCalledTimes(2);

    const tDimmedDraw = tBelowHeroStart + DIMMED_MIN_FRAME_INTERVAL_MS + 2;
    stepRaf(tDimmedDraw);
    expect(mockGlCtx.compiledSources).toContain(DIMMED_FRAG_SHADER);
    expect(mockGlCtx.drawArrays).toHaveBeenCalledTimes(3);
    const dimmedProgram = mockGlCtx.useProgram.mock.calls.at(-1)?.[0];
    expect(dimmedProgram).not.toBe(fullProgram);

    // Upward scroll jitter within hysteresis band stays on DIMMED_FRAG_SHADER at 12fps
    scrollBus.heroProgress = (1 + DIMMED_HERO_EXIT_THRESHOLD) / 2;
    stepRaf(tDimmedDraw + MIN_FRAME_INTERVAL_MS + 2);
    expect(mockGlCtx.drawArrays).toHaveBeenCalledTimes(3);

    const tHysteresisDraw = tDimmedDraw + DIMMED_MIN_FRAME_INTERVAL_MS + 2;
    stepRaf(tHysteresisDraw);
    expect(mockGlCtx.drawArrays).toHaveBeenCalledTimes(4);
    expect(mockGlCtx.useProgram).toHaveBeenLastCalledWith(dimmedProgram);

    // Scrolling back into the hero restores FRAG_SHADER and 30fps pacing on the next tick
    scrollBus.heroProgress = 0.5;
    const tHeroResumed = tHysteresisDraw + MIN_FRAME_INTERVAL_MS + 2;
    stepRaf(tHeroResumed);
    expect(mockGlCtx.drawArrays).toHaveBeenCalledTimes(5);
    expect(mockGlCtx.useProgram).toHaveBeenLastCalledWith(fullProgram);

    // Next 30fps frame draws without waiting for the 12fps interval
    stepRaf(tHeroResumed + MIN_FRAME_INTERVAL_MS + 2);
    expect(mockGlCtx.drawArrays).toHaveBeenCalledTimes(6);
    expect(mockGlCtx.useProgram).toHaveBeenLastCalledWith(fullProgram);

    // Unmount cleans up both compiled programs and buffer
    act(() => {
      root.unmount();
    });
    expect(mockGlCtx.deleteBuffer).toHaveBeenCalledTimes(1);
    expect(mockGlCtx.deleteProgram).toHaveBeenCalledTimes(2);
  });
});
