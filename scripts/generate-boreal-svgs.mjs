#!/usr/bin/env node
/**
 * Deterministically generates static boreal horizon SVG layers under public/boreal/.
 * Uses the exact integer RNG, FROST_PALETTE, and buildSpruce geometry originally
 * in src/components/boreal/CabinHorizonSvg.tsx so visual output is byte-for-byte
 * reproducible.
 *
 * Usage: node scripts/generate-boreal-svgs.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, "..", "public", "boreal");

/* ------------------------------------------------------------------ */
/* Palette (exact match to FROST_PALETTE in CabinHorizonSvg.tsx)       */
/* ------------------------------------------------------------------ */

const FROST_PALETTE = {
  treeBack: "#132038",
  treeBackShade: "#0d172a",
  treeFront: "#0a1322",
  treeFrontShade: "#060d18",
  treeSnow: "#b3c3d8",
  fgLit: "#0a111d",
  fgShade: "#03060b",
  fgSnow: "#8597b1",
  fgBank: "#18233a",
  ground: "#080b12",
};

/* ------------------------------------------------------------------ */
/* Deterministic geometry helpers (exact integer RNG)                  */
/* ------------------------------------------------------------------ */

const f = (n) => Math.round(n * 10) / 10;
const lerp = (a, b, t) => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
});
const P = (p) => `${f(p.x)} ${f(p.y)}`;

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pts = (list) => list.map(([x, y]) => ({ x, y }));

function interpY(p, x) {
  for (let i = 0; i < p.length - 1; i++) {
    if (x >= p[i].x && x <= p[i + 1].x) {
      const t = (x - p[i].x) / (p[i + 1].x - p[i].x);
      return p[i].y + (p[i + 1].y - p[i].y) * t;
    }
  }
  return p[p.length - 1].y;
}

/* ------------------------------------------------------------------ */
/* Spruce generator (exact match to CabinHorizonSvg.tsx)               */
/* ------------------------------------------------------------------ */

function buildSpruce(t, rand) {
  const { x, y, h, w, tiers } = t;
  const top = y - h;
  const crown = h * 0.88;
  const tierH = crown / tiers;
  const apex = { x, y: top };
  const trunkW = Math.max(0.8, w * 0.045);
  const trunkTop = top + crown;

  const side = (dir) => {
    const tips = [];
    const notches = [];
    for (let i = 0; i < tiers; i++) {
      const k = (i + 1) / tiers;
      const jit = 1 + (rand() - 0.5) * t.jitter;
      const half = (w / 2) * (0.22 + 0.78 * k) * jit;
      const ty = top + crown * k;
      tips.push({ x: x + dir * half, y: ty + tierH * 0.1 });
      notches.push({ x: x + dir * half * 0.42, y: ty - tierH * 0.22 });
    }
    return { tips, notches };
  };

  const R = side(1);
  const L = side(-1);

  const seq = (s, dir) => {
    const out = [];
    for (let i = 0; i < tiers; i++) {
      out.push(s.tips[i]);
      if (i < tiers - 1) out.push(s.notches[i]);
    }
    out.push({ x: x + dir * trunkW, y: trunkTop });
    out.push({ x: x + dir * trunkW, y });
    return out;
  };

  const rSeq = seq(R, 1);
  const lSeq = seq(L, -1).reverse();
  const body = `M${P(apex)}${rSeq.map((p) => `L${P(p)}`).join("")}${lSeq
    .map((p) => `L${P(p)}`)
    .join("")}Z`;
  const shade = `M${P(apex)}${rSeq.map((p) => `L${P(p)}`).join("")}L${f(x)} ${f(y)}Z`;

  const strips = (s) => {
    let d = "";
    for (let i = 0; i < tiers; i++) {
      const a = i === 0 ? apex : s.notches[i - 1];
      const b = s.tips[i];
      const th = t.snow * (0.6 + 0.4 * ((i + 1) / tiers));
      const p1 = lerp(a, b, i === 0 ? 0 : 0.12);
      const p2 = lerp(a, b, 0.8);
      const mid = lerp(p1, p2, 0.5);
      d += `M${P(p1)}L${P(p2)}L${f(p2.x)} ${f(p2.y + th * 0.7)}L${f(mid.x)} ${f(
        mid.y + th,
      )}L${f(p1.x)} ${f(p1.y + th * 0.55)}Z`;
    }
    return d;
  };

  return { body, shade, snowLit: strips(L), snowShade: strips(R) };
}

function scatterTrees(seed, x0, x1, step, heightAt, baseAt, opts = {}) {
  const rand = rng(seed);
  const out = [];
  let x = x0 + rand() * step * 0.5;
  while (x < x1) {
    const h = heightAt(x, rand());
    const w = h * (opts.widthRatio ?? 0.42) * (0.85 + rand() * 0.3);
    const tiers = Math.max(3, Math.min(9, Math.round(h / 12)));
    out.push(
      buildSpruce(
        {
          x: f(x),
          y: f(baseAt(x) + rand() * 4),
          h,
          w,
          tiers,
          jitter: 0.18,
          snow: opts.snow ?? Math.max(0.9, h * 0.02),
        },
        rand,
      ),
    );
    x += step * (0.6 + rand() * 0.8);
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Layer geometries                                                    */
/* ------------------------------------------------------------------ */

const MID_RIDGE = pts([
  [-60, 352], [200, 346], [420, 348], [640, 334], [800, 318], [920, 302],
  [1000, 296], [1100, 292], [1200, 296], [1300, 288], [1380, 286], [1500, 292],
]);
const ridgeY = (x) => interpY(MID_RIDGE, x);

const MID_BACK_TREES = [
  ...scatterTrees(11, -30, 640, 22, (_x, r) => 12 + r * 18, (x) => ridgeY(x) + 6),
  ...scatterTrees(
    12,
    640,
    1010,
    18,
    (x, r) => 26 + ((x - 640) / 370) * 38 + (r - 0.5) * 22,
    (x) => ridgeY(x) + 6,
  ),
  ...scatterTrees(13, 1210, 1480, 20, (_x, r) => 50 + r * 46, (x) => ridgeY(x) + 6),
];

const MID_FRONT_TREES = [
  ...scatterTrees(21, -30, 620, 46, (_x, r) => 18 + r * 20, (x) => ridgeY(x) + 22),
  ...scatterTrees(
    22,
    700,
    1000,
    22,
    (x, r) => 40 + ((x - 700) / 300) * 56 + (r - 0.5) * 18,
    (x) => ridgeY(x) + 22,
  ),
  ...scatterTrees(23, 1224, 1480, 24, (_x, r) => 70 + r * 62, (x) => ridgeY(x) + 22),
];

const FG_LEFT_TREES = (() => {
  const rand = rng(41);
  return [
    { x: 262, h: 120 },
    { x: 205, h: 190 },
    { x: 118, h: 270 },
    { x: 8, h: 360 },
  ].map((t) =>
    buildSpruce(
      {
        x: t.x,
        y: 434,
        h: t.h,
        w: t.h * 0.44,
        tiers: Math.round(t.h / 27),
        jitter: 0.22,
        snow: 3.4,
      },
      rand,
    ),
  );
})();

const FG_RIGHT_TREES = (() => {
  const rand = rng(51);
  return [
    { x: 1300, h: 230 },
    { x: 1452, h: 380 },
    { x: 1384, h: 320 },
  ].map((t) =>
    buildSpruce(
      {
        x: t.x,
        y: 434,
        h: t.h,
        w: t.h * 0.43,
        tiers: Math.round(t.h / 27),
        jitter: 0.22,
        snow: 3.4,
      },
      rand,
    ),
  );
})();

/* ------------------------------------------------------------------ */
/* SVG serialization                                                   */
/* ------------------------------------------------------------------ */

function renderTree(geo, fill, shade, snow, snowOpacity = 0.85) {
  const snowShadeOpacity = Number((snowOpacity * 0.45).toFixed(4));
  return [
    "<g>",
    `<path d="${geo.body}" fill="${fill}"/>`,
    `<path d="${geo.shade}" fill="${shade}" opacity="0.75"/>`,
    `<path d="${geo.snowLit}" fill="${snow}" opacity="${snowOpacity}"/>`,
    `<path d="${geo.snowShade}" fill="${snow}" opacity="${snowShadeOpacity}"/>`,
    "</g>",
  ].join("");
}

function wrapSvg(inner) {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="420" viewBox="0 0 1440 420" preserveAspectRatio="xMaxYMax slice">` +
    inner +
    `</svg>\n`
  );
}

export function buildBorealSvgs() {
  const p = FROST_PALETTE;

  const midForestTrees = wrapSvg(
    [
      ...MID_BACK_TREES.map((g) =>
        renderTree(g, p.treeBack, p.treeBackShade, p.treeSnow, 0.55),
      ),
      ...MID_FRONT_TREES.map((g) =>
        renderTree(g, p.treeFront, p.treeFrontShade, p.treeSnow, 0.7),
      ),
    ].join(""),
  );

  const foregroundLeft = wrapSvg(
    [
      `<defs>`,
      `<linearGradient id="boreal-fgl-bank" x1="0" y1="376" x2="0" y2="420" gradientUnits="userSpaceOnUse">`,
      `<stop offset="0" stop-color="${p.fgBank}"/>`,
      `<stop offset="1" stop-color="${p.ground}"/>`,
      `</linearGradient>`,
      `</defs>`,
      ...FG_LEFT_TREES.map((g) =>
        renderTree(g, p.fgLit, p.fgShade, p.fgSnow, 0.5),
      ),
      `<path d="M-40 352C20 346 90 350 170 364L150 366L162 372L132 370L140 377L108 372L112 380L80 373L80 381L50 372L46 380L18 370L10 378L-40 372Z" fill="${p.fgShade}"/>`,
      `<path d="M-40 350C20 344 90 348 170 362C110 354 40 352 -40 356Z" fill="${p.fgSnow}" opacity="0.55"/>`,
      `<path d="M-600 440V382C-100 378 120 372 240 386C300 394 340 404 390 440Z" fill="url(#boreal-fgl-bank)"/>`,
      `<path d="M-100 380C60 374 160 374 240 386" fill="none" stroke="${p.fgSnow}" stroke-opacity="0.35" stroke-width="1.2"/>`,
    ].join(""),
  );

  const foregroundRight = wrapSvg(
    [
      `<defs>`,
      `<linearGradient id="boreal-fgr-bank" x1="0" y1="368" x2="0" y2="418" gradientUnits="userSpaceOnUse">`,
      `<stop offset="0" stop-color="${p.fgBank}"/>`,
      `<stop offset="1" stop-color="${p.ground}"/>`,
      `</linearGradient>`,
      `<linearGradient id="boreal-fgr-fade" x1="0" y1="394" x2="0" y2="416" gradientUnits="userSpaceOnUse">`,
      `<stop offset="0" stop-color="${p.ground}" stop-opacity="0"/>`,
      `<stop offset="1" stop-color="${p.ground}"/>`,
      `</linearGradient>`,
      `</defs>`,
      `<path d="M-600 520V404C200 400 700 402 1000 398C1200 394 1320 380 1480 372H2040V520Z" fill="url(#boreal-fgr-bank)"/>`,
      `<path d="M1000 398C1200 394 1320 380 1480 372" fill="none" stroke="${p.fgSnow}" stroke-opacity="0.4" stroke-width="1.2"/>`,
      ...FG_RIGHT_TREES.map((g) =>
        renderTree(g, p.fgLit, p.fgShade, p.fgSnow, 0.5),
      ),
      `<rect x="-600" y="394" width="2640" height="26" fill="url(#boreal-fgr-fade)"/>`,
      `<rect x="-600" y="416" width="2640" height="120" fill="${p.ground}"/>`,
    ].join(""),
  );

  return {
    "mid-forest-trees.svg": midForestTrees,
    "foreground-left.svg": foregroundLeft,
    "foreground-right.svg": foregroundRight,
  };
}

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const files = buildBorealSvgs();
  for (const [name, content] of Object.entries(files)) {
    const target = path.join(OUT_DIR, name);
    fs.writeFileSync(target, content, "utf8");
    console.log(`Generated ${path.relative(process.cwd(), target)} (${content.length} B)`);
  }
}
