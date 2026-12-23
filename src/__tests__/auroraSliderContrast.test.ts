import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

type Rgb = readonly [number, number, number];

const readSource = (relativePath: string) =>
  fs.readFileSync(path.resolve(process.cwd(), relativePath), "utf8");

function parseHexColor(hex: string): Rgb {
  const normalized = hex.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) {
    throw new Error(`Expected 6-digit hex color, got "${hex}"`);
  }
  return [
    Number.parseInt(normalized.slice(0, 2), 16),
    Number.parseInt(normalized.slice(2, 4), 16),
    Number.parseInt(normalized.slice(4, 6), 16),
  ];
}

function compositeOver(fg: Rgb, alpha: number, bg: Rgb): Rgb {
  return [
    fg[0] * alpha + bg[0] * (1 - alpha),
    fg[1] * alpha + bg[1] * (1 - alpha),
    fg[2] * alpha + bg[2] * (1 - alpha),
  ];
}

function relativeLuminance([r, g, b]: Rgb): number {
  const linearize = (channel: number) => {
    const srgb = channel / 255;
    return srgb <= 0.04045
      ? srgb / 12.92
      : Math.pow((srgb + 0.055) / 1.055, 2.4);
  };
  return (
    0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b)
  );
}

function contrastRatio(a: Rgb, b: Rgb): number {
  const l1 = relativeLuminance(a);
  const l2 = relativeLuminance(b);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

describe("Aurora slider unfilled track contrast (WCAG 2.2 SC 1.4.11)", () => {
  const css = readSource("src/app/globals.css");

  it("defines --slider-track-unfilled in :root and uses it in .aurora-slider", () => {
    const rootMatch = css.match(/:root\s*\{([\s\S]*?)\}/);
    expect(rootMatch).not.toBeNull();

    const tokenMatch = rootMatch![1].match(
      /--slider-track-unfilled:\s*(#[0-9a-fA-F]{6})\s*;/,
    );
    expect(tokenMatch).not.toBeNull();

    const sliderRuleMatch = css.match(/\.aurora-slider\s*\{([\s\S]*?)\}/);
    expect(sliderRuleMatch).not.toBeNull();

    const sliderRule = sliderRuleMatch![1];
    expect(sliderRule).toContain("var(--slider-track-unfilled)");
    expect(sliderRule).toContain("#2dd4bf");
    expect(sliderRule).toContain("#a78bfa");
    expect(sliderRule).not.toContain("rgba(148, 163, 184, 0.2)");
  });

  it("meets at least 3.0:1 non-text contrast against all sidebar and mobile drawer surfaces", () => {
    const tokenMatch = css.match(
      /--slider-track-unfilled:\s*(#[0-9a-fA-F]{6})\s*;/,
    );
    expect(tokenMatch).not.toBeNull();

    const unfilledTrack = parseHexColor(tokenMatch![1]);
    const pageBg = parseHexColor("#080b12");
    const white: Rgb = [255, 255, 255];

    const surfaces: Array<{ name: string; color: Rgb }> = [
      {
        name: "desktop sidebar top stop + bg-white/[0.03] card",
        color: compositeOver(
          white,
          0.03,
          compositeOver([11, 18, 34], 0.94, pageBg),
        ),
      },
      {
        name: "desktop sidebar bottom stop + bg-white/[0.03] card",
        color: compositeOver(
          white,
          0.03,
          compositeOver([7, 11, 20], 0.92, pageBg),
        ),
      },
      {
        name: "prefers-reduced-transparency sidebar + bg-white/[0.03] card",
        color: compositeOver(white, 0.03, parseHexColor("#0c1322")),
      },
      {
        name: "mobile drawer bg-[#070b14]/96 + bg-white/[0.03] card",
        color: compositeOver(
          white,
          0.03,
          compositeOver([7, 11, 20], 0.96, pageBg),
        ),
      },
      {
        name: "desktop sidebar top over the brightest possible backdrop",
        color: compositeOver(white, 0.03, compositeOver([11, 18, 34], 0.94, white)),
      },
      {
        name: "desktop sidebar bottom over the brightest possible backdrop",
        color: compositeOver(white, 0.03, compositeOver([7, 11, 20], 0.92, white)),
      },
      {
        name: "mobile drawer over the brightest possible backdrop",
        color: compositeOver(white, 0.03, compositeOver([7, 11, 20], 0.96, white)),
      },
      {
        name: "base page background #080b12",
        color: pageBg,
      },
    ];

    for (const surface of surfaces) {
      const ratio = contrastRatio(unfilledTrack, surface.color);
      expect(
        ratio,
        `${surface.name} contrast ratio ${ratio.toFixed(2)}:1 should be >= 3.0:1`,
      ).toBeGreaterThanOrEqual(3.0);
    }
  });

  it("provides a forced-colors fallback border for .aurora-slider", () => {
    const forcedColorsMatch = css.match(
      /@media\s*\(forced-colors:\s*active\)\s*\{([\s\S]*?)\n  \}/,
    );
    expect(forcedColorsMatch).not.toBeNull();
    expect(forcedColorsMatch![1]).toContain(".aurora-slider");
    expect(forcedColorsMatch![1]).toMatch(/border:\s*1px\s+solid\s+CanvasText\s*;/);
  });
});
