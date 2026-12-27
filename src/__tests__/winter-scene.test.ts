// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from "vitest";
import { Texture, TextureLoader, type Scene } from "three";
import { createWinterScene } from "@/components/winter/scene";
import type { BorealAtmosphereActionsValue } from "@/components/boreal/BorealAtmosphereContext";

// Keep the real geometry, materials and animation controller. Only the GPU
// boundary and texture downloads need stand-ins in the DOM test environment.
const gpu = vi.hoisted(() => ({
  render: vi.fn<(scene: Scene) => void>(),
  setDrawingBufferSize: vi.fn(),
  dispose: vi.fn(),
  getContext: () => ({ isContextLost: () => false }),
}));
vi.mock("three", async (importOriginal) => ({
  ...(await importOriginal<typeof import("three")>()),
  WebGLRenderer: class {
    constructor() {
      return gpu;
    }
  },
}));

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
  const textures: Texture[] = [];
  const load = vi
    .spyOn(TextureLoader.prototype, "loadAsync")
    .mockImplementation(async () => {
      const texture = new Texture(document.createElement("img"));
      vi.spyOn(texture, "dispose");
      textures.push(texture);
      return texture;
    });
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
  release = await createWinterScene(canvas, state);
  return {
    state,
    intersect,
    frames,
    refresh,
    header,
    canvas,
    textures,
    unsubscribe,
    disconnect,
    load,
  };
}

it("loads small textures and caps drawing resolution on portrait phones", async () => {
  const { load } = await mount(390, 844);
  expect(load.mock.calls.map(([url]) => url)).toEqual(
    ["ridge", "lodge", "pines"].map(
      (name) => "/winter/" + name + "-small.webp",
    ),
  );
  expect(gpu.setDrawingBufferSize).toHaveBeenCalledWith(390, 844, 1.5);
});

it("caps the desktop drawing buffer even at high pixel ratios", async () => {
  await mount(2560, 1440);
  const [width, height, ratio] = gpu.setDrawingBufferSize.mock.calls[0];
  expect(width * height * ratio * ratio).toBeLessThanOrEqual(2560001);
});

it("stops offscreen, resumes once, and redraws paused changes without a continuous frame loop", async () => {
  const { frames, state, intersect, refresh } = await mount(390, 844);
  expect(frames.size).toBe(1);
  intersect(false);
  expect(frames.size).toBe(0);
  intersect(true);
  refresh();
  expect(frames.size).toBe(1);
  state.motionPausedRef.current = true;
  refresh();
  expect(frames.size).toBe(0);
  gpu.render.mockClear();
  state.snowRef.current = "still";
  refresh();
  expect(gpu.render).toHaveBeenCalledTimes(1);
  expect(frames.size).toBe(0);
  const snow = gpu.render.mock.calls[0][0].children.filter(
    (obj) => obj.type === "Points",
  );
  expect(snow).toHaveLength(3);
  expect(snow.every((layer) => !layer.visible)).toBe(true);
});

it("shows the still scene on context loss and releases GPU resources on teardown", async () => {
  const { header, canvas, frames, textures, unsubscribe, disconnect } =
    await mount(1440, 900);
  expect(header.hasAttribute("data-live")).toBe(true);
  canvas.dispatchEvent(new Event("webglcontextlost"));
  expect(header.hasAttribute("data-live")).toBe(false);
  expect(frames.size).toBe(0);
  canvas.dispatchEvent(new Event("webglcontextrestored"));
  expect(frames.size).toBe(1);
  release?.();
  release = undefined;
  expect(disconnect).toHaveBeenCalledOnce();
  expect(unsubscribe).toHaveBeenCalledOnce();
  expect(gpu.dispose).toHaveBeenCalledOnce();
  for (const texture of textures)
    expect(texture.dispose).toHaveBeenCalledOnce();
  expect(frames.size).toBe(0);
});
