// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from "vitest";
import { createWinterScene } from "@/components/winter/scene";
import type { BorealAtmosphereActionsValue } from "@/components/boreal/BorealAtmosphereContext";

// Exercise the real controller and resource lifecycle. The DOM runner doesn't
// have a GPU, so record the WebGL calls at the canvas boundary.
function mockContext() {
  const gpu = {
    POINTS: 0,
    TRIANGLE_STRIP: 5,
    drawArrays: vi.fn(),
    viewport: vi.fn(),
    deleteTexture: vi.fn(),
    deleteBuffer: vi.fn(),
    deleteProgram: vi.fn(),
    deleteVertexArray: vi.fn(),
    getProgramParameter: () => true,
    isContextLost: () => false,
    getExtension: () => null,
    getAttribLocation: () => 0,
  };
  const context = new Proxy(gpu, {
    get(target, key) {
      if (key in target) return Reflect.get(target, key);
      if (String(key).startsWith("create")) return () => ({});
      return () => undefined;
    },
  }) as unknown as WebGL2RenderingContext;
  return { gpu, context };
}

let release: (() => void) | undefined;
afterEach(() => {
  release?.();
  release = undefined;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

async function mount(width: number, height: number) {
  const canvas = document.createElement("canvas");
  const header = document.createElement("header");
  header.append(canvas);
  Object.defineProperty(header, "clientHeight", { value: height });
  Object.defineProperties(canvas, {
    clientWidth: { value: width },
    clientHeight: { value: height },
  });
  vi.spyOn(window, "devicePixelRatio", "get").mockReturnValue(3);
  const { gpu, context } = mockContext();
  const load = vi.fn(async (url: string) => new Response(url));
  const close = vi.fn();
  class Bitmap {
    close = close;
  }
  vi.stubGlobal("fetch", load);
  vi.stubGlobal("ImageBitmap", Bitmap);
  vi.stubGlobal("createImageBitmap", async () => new Bitmap());
  let intersect!: (visible: boolean) => void;
  const disconnect = vi.fn();
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
        intersect = (visible) => callback([{ isIntersecting: visible }]);
      }
      observe() {}
      disconnect = disconnect;
    },
  );
  const frames = new Map<number, FrameRequestCallback>();
  let id = 0;
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
    frames.set(++id, cb);
    return id;
  });
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation((n) => {
    frames.delete(n);
  });
  let refresh!: () => void;
  const unsubscribe = vi.fn();
  const state: BorealAtmosphereActionsValue = {
    motionPausedRef: { current: false },
    snowRef: { current: "flurry" },
    stokedRef: { current: false },
    auroraStrengthRef: { current: 60 },
    toggleMotionPaused: vi.fn(),
    toggleSnow: vi.fn(),
    toggleStoked: vi.fn(),
    cycleAurora: vi.fn(),
    subscribeAtmosphereChange(listener) {
      refresh = listener;
      return unsubscribe;
    },
  };
  release = await createWinterScene(canvas, state, context);
  return {
    state,
    intersect,
    frames,
    refresh,
    header,
    canvas,
    gpu,
    close,
    unsubscribe,
    disconnect,
    load,
  };
}

it("loads small textures and caps drawing resolution on portrait phones", async () => {
  const { load, gpu, close } = await mount(390, 844);
  expect(load.mock.calls.map(([url]) => url)).toEqual(
    ["ridge", "lodge", "pines"].map(
      (name) => "/winter/" + name + "-small.webp",
    ),
  );
  expect(gpu.viewport).toHaveBeenCalledWith(0, 0, 585, 1266);
  expect(close).toHaveBeenCalledTimes(3);
});

it("caps the desktop drawing buffer even at high pixel ratios", async () => {
  const { gpu } = await mount(2560, 1440);
  const [, , width, height] = gpu.viewport.mock.calls[0];
  expect(width * height).toBeLessThanOrEqual(2560001);
});

it("stops offscreen, resumes once, and redraws paused changes without a continuous frame loop", async () => {
  const { frames, state, intersect, refresh, gpu } = await mount(390, 844);
  expect(frames.size).toBe(1);
  intersect(false);
  expect(frames.size).toBe(0);
  intersect(true);
  refresh();
  expect(frames.size).toBe(1);
  state.motionPausedRef.current = true;
  refresh();
  expect(frames.size).toBe(0);
  expect(gpu.drawArrays.mock.calls.slice(-7).map(([mode]) => mode)).toEqual([
    5, 5, 0, 5, 0, 5, 0,
  ]);
  gpu.drawArrays.mockClear();
  state.snowRef.current = "still";
  refresh();
  expect(gpu.drawArrays).toHaveBeenCalledTimes(4);
  expect(
    gpu.drawArrays.mock.calls.every(([mode]) => mode === gpu.TRIANGLE_STRIP),
  ).toBe(true);
  expect(frames.size).toBe(0);
});

it("shows the still scene on context loss and releases GPU resources on teardown", async () => {
  const { header, canvas, frames, gpu, close, unsubscribe, disconnect } =
    await mount(1440, 900);
  expect(header.hasAttribute("data-live")).toBe(true);
  const lost = new Event("webglcontextlost", { cancelable: true });
  canvas.dispatchEvent(lost);
  expect(lost.defaultPrevented).toBe(true);
  expect(header.hasAttribute("data-live")).toBe(false);
  expect(frames.size).toBe(0);
  canvas.dispatchEvent(new Event("webglcontextrestored"));
  await vi.waitFor(() => expect(header.hasAttribute("data-live")).toBe(true));
  expect(frames.size).toBe(1);
  expect(close).toHaveBeenCalledTimes(6);
  release?.();
  release = undefined;
  expect(disconnect).toHaveBeenCalledOnce();
  expect(unsubscribe).toHaveBeenCalledOnce();
  expect(gpu.deleteProgram).toHaveBeenCalledTimes(3);
  expect(gpu.deleteTexture).toHaveBeenCalledTimes(3);
  expect(gpu.deleteBuffer).toHaveBeenCalledTimes(4);
  expect(gpu.deleteVertexArray).toHaveBeenCalledTimes(5);
  expect(frames.size).toBe(0);
});
