import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  DIMMED_FRAG_SHADER,
  DIMMED_HERO_ENTER_THRESHOLD,
  DIMMED_HERO_EXIT_THRESHOLD,
  DIMMED_MIN_FRAME_INTERVAL_MS,
  DIMMED_TARGET_FPS,
  FRAG_SHADER,
  GL_RESOLUTION_SCALE,
  MIN_FRAME_INTERVAL_MS,
  resolveDimmedMode,
  SNOW_ALPHA_STYLES,
  SNOW_LINE_WIDTHS,
  STAR_ALPHA_BUCKETS,
  STAR_TINTS,
  TARGET_FPS,
} from "@/components/boreal/BorealBackdropCanvas";

describe("BorealBackdropCanvas performance budget", () => {
  it("renders WebGL at 0.5x CSS resolution (518,400 pixels at 1920x1080)", () => {
    expect(GL_RESOLUTION_SCALE).toBe(0.5);
    const width = Math.round(1920 * GL_RESOLUTION_SCALE);
    const height = Math.round(1080 * GL_RESOLUTION_SCALE);
    expect(width).toBe(960);
    expect(height).toBe(540);
    expect(width * height).toBe(518_400);
  });

  it("uses 3 FBM octaves and stays at or below 14.0M noise() calls per 1080p frame and 420M/s at 30fps", () => {
    const octaveMatch = FRAG_SHADER.match(
      /for\s*\(\s*int\s+i\s*=\s*0\s*;\s*i\s*<\s*(\d+)\s*;\s*i\+\+\s*\)/,
    );
    expect(octaveMatch).not.toBeNull();
    const octaves = Number(octaveMatch![1]);
    expect(octaves).toBe(3);

    // 3 direct fbm() calls in main() + 2 inside waveRibbon() invoked 3 times = 9 fbm() calls/pixel
    const fbmCallsInWaveRibbon = (
      FRAG_SHADER.split("float waveRibbon")[1]
        .split("void main")[0]
        .match(/\bfbm\(/g) ?? []
    ).length;
    const mainBody = FRAG_SHADER.split("void main")[1];
    const directFbmCallsInMain = (mainBody.match(/\bfbm\(/g) ?? []).length;
    const waveRibbonCallsInMain = (mainBody.match(/\bwaveRibbon\(/g) ?? [])
      .length;
    const totalFbmPerPixel =
      directFbmCallsInMain + waveRibbonCallsInMain * fbmCallsInWaveRibbon;

    expect(totalFbmPerPixel).toBe(9);

    const noisePerPixel = totalFbmPerPixel * octaves;
    expect(noisePerPixel).toBe(27);

    const pixels1080p =
      Math.round(1920 * GL_RESOLUTION_SCALE) *
      Math.round(1080 * GL_RESOLUTION_SCALE);
    const noisePerFrame = pixels1080p * noisePerPixel;
    expect(noisePerFrame).toBe(13_996_800);
    expect(noisePerFrame).toBeLessThan(15_000_000);

    const noisePerSecondAt30Fps = noisePerFrame * TARGET_FPS;
    expect(noisePerSecondAt30Fps).toBeLessThanOrEqual(420_000_000);
  });

  it("caps animation loop at 30fps (minimum 33.3ms interval)", () => {
    expect(TARGET_FPS).toBe(30);
    expect(MIN_FRAME_INTERVAL_MS).toBeGreaterThanOrEqual(33.3);
  });

  it("bounds worst-case desktop hero 2D particle draw calls to 20 or fewer with precomputed snow styles", () => {
    const maxStarDraws = STAR_TINTS.length * STAR_ALPHA_BUCKETS.length;
    const maxGlintDraws = 1;
    const maxSnowStreakDraws =
      SNOW_ALPHA_STYLES.length * SNOW_LINE_WIDTHS.length;
    const maxSnowCircleDraws = SNOW_ALPHA_STYLES.length;

    expect(maxStarDraws + maxGlintDraws + maxSnowStreakDraws).toBeLessThanOrEqual(
      20,
    );
    expect(maxStarDraws + maxGlintDraws + maxSnowCircleDraws).toBeLessThanOrEqual(
      20,
    );

    for (const style of SNOW_ALPHA_STYLES) {
      expect(style).toMatch(/^rgba\(226, 239, 250, 0\.\d+\)$/);
    }
  });

  it("caches glCanvas.style.display mutations and avoids per-flake rgba() template allocations", () => {
    const sourcePath = path.resolve(
      process.cwd(),
      "src/components/boreal/BorealBackdropCanvas.tsx",
    );
    const source = fs.readFileSync(sourcePath, "utf8");

    // Only setGlDisplay should assign glCanvas.style.display
    const displayWrites = source.match(/glCanvas\.style\.display\s*=/g) ?? [];
    expect(displayWrites).toHaveLength(1);

    // No dynamic rgba(226, 239, 250, ${...}) template literal in the snowflake loop
    expect(source).not.toMatch(/`rgba\(226,\s*239,\s*250,/);
  });

  it("avoids continuous backdrop-filter / backdrop-blur compositing over the 30fps canvas", () => {
    const globalsCssPath = path.resolve(process.cwd(), "src/app/globals.css");
    const globalsCss = fs.readFileSync(globalsCssPath, "utf8");

    expect(globalsCss).not.toMatch(/backdrop-filter\s*:/i);
    expect(globalsCss).toContain("@media (prefers-reduced-transparency: reduce)");

    const collectSourceFiles = (dir: string): string[] => {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      const files: string[] = [];
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          files.push(...collectSourceFiles(fullPath));
        } else if (/\.(tsx?|css)$/.test(entry.name)) {
          files.push(fullPath);
        }
      }
      return files;
    };

    const componentFiles = collectSourceFiles(
      path.resolve(process.cwd(), "src/components"),
    );
    const appFiles = collectSourceFiles(path.resolve(process.cwd(), "src/app"));

    for (const filePath of [...componentFiles, ...appFiles]) {
      const content = fs.readFileSync(filePath, "utf8");
      const rel = path.relative(process.cwd(), filePath);
      expect(content, `${rel} must not use backdrop-blur`).not.toMatch(
        /\bbackdrop-blur(?:-[a-z0-9[\]]+)?\b/,
      );
      expect(content, `${rel} must not use backdrop-filter`).not.toMatch(
        /backdrop-filter\s*:/i,
      );
    }
  });

  it("reduces FBM octaves and frame rate on dimmed routes", () => {
    const octaveMatch = DIMMED_FRAG_SHADER.match(
      /for\s*\(\s*int\s+i\s*=\s*0\s*;\s*i\s*<\s*(\d+)\s*;\s*i\+\+\s*\)/,
    );
    expect(octaveMatch).not.toBeNull();
    const dimmedOctaves = Number(octaveMatch![1]);
    expect(dimmedOctaves).toBe(2);

    const fbmCallsInWaveRibbon = (
      DIMMED_FRAG_SHADER.split("float waveRibbon")[1]
        .split("void main")[0]
        .match(/\bfbm\(/g) ?? []
    ).length;
    const mainBody = DIMMED_FRAG_SHADER.split("void main")[1];
    const directFbmCallsInMain = (mainBody.match(/\bfbm\(/g) ?? []).length;
    const waveRibbonCallsInMain = (mainBody.match(/\bwaveRibbon\(/g) ?? [])
      .length;
    const dimmedFbmPerPixel =
      directFbmCallsInMain + waveRibbonCallsInMain * fbmCallsInWaveRibbon;

    expect(dimmedFbmPerPixel).toBe(7);
    expect(dimmedFbmPerPixel * dimmedOctaves).toBe(14);
    expect(DIMMED_TARGET_FPS).toBe(12);
    expect(DIMMED_TARGET_FPS).toBeLessThan(TARGET_FPS);
    expect(DIMMED_MIN_FRAME_INTERVAL_MS).toBeGreaterThan(MIN_FRAME_INTERVAL_MS);

    const pixels1080p =
      Math.round(1920 * GL_RESOLUTION_SCALE) *
      Math.round(1080 * GL_RESOLUTION_SCALE);
    const dimmedNoisePerSecond =
      pixels1080p * (dimmedFbmPerPixel * dimmedOctaves) * DIMMED_TARGET_FPS;
    expect(dimmedNoisePerSecond).toBe(87_091_200);
  });

  it("evaluates dimmed mode on non-home routes and below the homepage hero with hysteresis", () => {
    expect(DIMMED_HERO_ENTER_THRESHOLD).toBe(1);
    expect(DIMMED_HERO_EXIT_THRESHOLD).toBeLessThan(DIMMED_HERO_ENTER_THRESHOLD);

    // Non-home routes are always dimmed regardless of heroProgress
    expect(resolveDimmedMode(false, 0, false)).toBe(true);
    expect(resolveDimmedMode(false, 0.5, true)).toBe(true);

    // Home route stays full-rate inside the hero
    expect(resolveDimmedMode(true, 0, false)).toBe(false);
    expect(resolveDimmedMode(true, 0.95, false)).toBe(false);

    // Reaching heroProgress >= 1 enters dimmed mode
    expect(resolveDimmedMode(true, 1, false)).toBe(true);

    // Small upward scroll within the hysteresis band stays dimmed
    const insideHysteresis =
      (DIMMED_HERO_ENTER_THRESHOLD + DIMMED_HERO_EXIT_THRESHOLD) / 2;
    expect(resolveDimmedMode(true, insideHysteresis, true)).toBe(true);

    // Scrolling back past the exit threshold resumes full-rate hero rendering
    expect(resolveDimmedMode(true, DIMMED_HERO_EXIT_THRESHOLD, true)).toBe(false);
    expect(resolveDimmedMode(true, 0.5, true)).toBe(false);
    expect(resolveDimmedMode(true, 0, true)).toBe(false);
  });
});
