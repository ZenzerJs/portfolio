#!/usr/bin/env node
/**
 * Deterministically generates static boreal horizon SVG layers under public/boreal/.
 * Uses a deterministic integer RNG and FROST_PALETTE so visual output is byte-for-byte
 * reproducible across runs.
 *
 * Usage: node scripts/generate-boreal-svgs.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, "..", "public", "boreal");

/* ------------------------------------------------------------------ */
/* Palette                                                             */
/* ------------------------------------------------------------------ */

const FROST_PALETTE = {
  farBack: "#1a2944",
  farBackShade: "#0f1a2e",
  farFront: "#12203a",
  farFrontShade: "#0b1526",
  farSnow: "#a7b9d3",
  haze: "#1c2c47",
  ridgeTop: "#7d90ad",
  ridgeBottom: "#172235",
  ridgeRim: "#d5e1ef",
  treeBack: "#132038",
  treeBackShade: "#0d172a",
  treeFront: "#0a1322",
  treeFrontShade: "#060d18",
  treeSnow: "#b3c3d8",
  snowTop: "#c3d1e2",
  snowMid: "#5b6d89",
  snowLow: "#1a2538",
  snowRim: "#e6eef7",
  snowShadow: "#33445f",
  roofSnowTop: "#f1f6fb",
  roofSnowBottom: "#a3b4ca",
  icicle: "#dbeafe",
  fgLit: "#0a111d",
  fgShade: "#03060b",
  fgSnow: "#8597b1",
  fgBank: "#18233a",
  ground: "#080b12",
};

const WOOD = "#3d2b1f";
const WOOD_DARK = "#22170f";
const WOOD_LIGHT = "#6a4c34";
const WOOD_SHADE = "#1d140e";
const RECESS = "#0f0a07";
const STONE = "#4b505c";
const STONE_DARK = "#2a2e37";
const LOG_END = "#7c5536";
const LOG_RING = "#a37a52";

/* ------------------------------------------------------------------ */
/* Deterministic geometry helpers (exact integer RNG)                  */
/* ------------------------------------------------------------------ */

const f = (n) => Math.round(n * 10) / 10;
const fi = (n) => Math.round(n);
const lerp = (a, b, t) => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
});
const P = (p) => `${f(p.x)} ${f(p.y)}`;
const Pi = (p) => `${fi(p.x)} ${fi(p.y)}`;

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

/** Catmull-Rom spline through points, as cubic beziers (no leading M). */
function smoothThrough(p) {
  let d = "";
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] ?? p[i];
    const p1 = p[i];
    const p2 = p[i + 1];
    const p3 = p[i + 2] ?? p2;
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += `C${P(c1)} ${P(c2)} ${P(p2)}`;
  }
  return d;
}

/* ------------------------------------------------------------------ */
/* Spruce generators                                                   */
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

/**
 * Compact integer-rounded spruce builder for distant mid-forest trees.
 * Uses integer coordinates and crisp 3-point snow wedges so dozens of distant
 * trees merge into a handful of lightweight <path> elements.
 */
function buildDistantSpruce(t, rand, { includeSnowShade = false } = {}) {
  const { x, y, h, w, tiers } = t;
  const top = y - h;
  const crown = h * 0.88;
  const tierH = crown / tiers;
  const apex = { x, y: top };
  const trunkW = Math.max(1, w * 0.045);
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
  const body = `M${Pi(apex)}${rSeq.map((p) => `L${Pi(p)}`).join("")}${lSeq
    .map((p) => `L${Pi(p)}`)
    .join("")}Z`;
  const shade = `M${Pi(apex)}${rSeq.map((p) => `L${Pi(p)}`).join("")}L${fi(x)} ${fi(y)}Z`;

  const wedges = (s) => {
    if (h < 24) return "";
    let d = "";
    for (let i = 0; i < tiers; i++) {
      const a = i === 0 ? apex : s.notches[i - 1];
      const b = s.tips[i];
      const th = Math.max(1, Math.round(t.snow * (0.6 + 0.4 * ((i + 1) / tiers))));
      const p1 = lerp(a, b, i === 0 ? 0 : 0.15);
      const p2 = lerp(a, b, 0.8);
      d += `M${Pi(p1)}L${Pi(p2)}v${th}Z`;
    }
    return d;
  };

  return {
    body,
    shade,
    snowLit: wedges(L),
    snowShade: includeSnowShade ? wedges(R) : "",
  };
}

function scatterDistantTrees(seed, x0, x1, step, heightAt, baseAt, opts = {}) {
  const rand = rng(seed);
  const out = [];
  let x = x0 + rand() * step * 0.5;
  while (x < x1) {
    const h = heightAt(x, rand());
    const w = h * (opts.widthRatio ?? 0.42) * (0.85 + rand() * 0.3);
    const tiers = Math.max(2, Math.min(6, Math.round(h / 16)));
    out.push(
      buildDistantSpruce(
        {
          x: fi(x),
          y: fi(baseAt(x) + rand() * 4),
          h,
          w,
          tiers,
          jitter: 0.18,
          snow: opts.snow ?? Math.max(1, h * 0.025),
        },
        rand,
        { includeSnowShade: Boolean(opts.includeSnowShade) },
      ),
    );
    x += step * (0.6 + rand() * 0.8);
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Layer 1 — far mountains geometry                                    */
/* ------------------------------------------------------------------ */

const BACK_RANGE = pts([
  [-60, 320], [40, 304], [130, 314], [220, 292], [310, 306], [410, 280],
  [492, 294], [580, 262], [652, 276], [736, 228], [796, 248], [858, 198],
  [904, 216], [962, 170], [1012, 204], [1062, 186], [1122, 222], [1180, 192],
  [1242, 150], [1302, 198], [1352, 180], [1404, 212], [1500, 196],
]);

const FRONT_RANGE = pts([
  [-60, 338], [70, 324], [176, 336], [276, 316], [376, 328], [466, 306],
  [556, 320], [646, 298], [716, 308], [796, 272], [866, 294], [928, 254],
  [988, 278], [1038, 262], [1098, 286], [1158, 264], [1210, 282], [1280, 238],
  [1342, 272], [1400, 256], [1500, 270],
]);

function rangeGeo(range, capBelow) {
  const ridge = `M${range.map(P).join("L")}`;
  const body = `${ridge}L1500 440L-60 440Z`;
  let caps = "";
  let facets = "";
  for (let i = 1; i < range.length - 1; i++) {
    const pk = range[i];
    const l = range[i - 1];
    const r = range[i + 1];
    if (!(pk.y < l.y && pk.y < r.y)) continue;
    const dx = r.x - pk.x;
    facets += `M${P(pk)}L${P(r)}L${f(r.x)} 440L${f(pk.x + dx * 0.3)} 440Z`;
    if (pk.y >= capBelow) continue;
    const c = 0.44;
    const lc = lerp(pk, l, c);
    const rc = lerp(pk, r, c);
    const drop = (lc.y + rc.y) / 2 - pk.y;
    const offs = [0.35, -0.12, 0.55, 0.02, 0.3];
    let jag = "";
    offs.forEach((o, j) => {
      const b = lerp(rc, lc, (j + 1) / 6);
      jag += `L${f(b.x)} ${f(b.y + o * drop)}`;
    });
    caps += `M${P(pk)}L${P(rc)}${jag}L${P(lc)}Z`;
  }
  return { ridge, body, caps, facets };
}

const BACK_GEO = rangeGeo(BACK_RANGE, 232);
const FRONT_GEO = rangeGeo(FRONT_RANGE, 280);

/* ------------------------------------------------------------------ */
/* Layer 2 — mid forest ridge + optimized distant trees                */
/* ------------------------------------------------------------------ */

const MID_RIDGE = pts([
  [-60, 352], [200, 346], [420, 348], [640, 334], [800, 318], [920, 302],
  [1000, 296], [1100, 292], [1200, 296], [1300, 288], [1380, 286], [1500, 292],
]);
const MID_RIDGE_TOP = `M${P(MID_RIDGE[0])}${smoothThrough(MID_RIDGE)}`;
const MID_RIDGE_BODY = `${MID_RIDGE_TOP}L1500 440L-60 440Z`;
const ridgeY = (x) => interpY(MID_RIDGE, x);

const MID_BACK_TREES = [
  ...scatterDistantTrees(11, -30, 640, 22, (_x, r) => 12 + r * 18, (x) => ridgeY(x) + 6),
  ...scatterDistantTrees(
    12,
    640,
    1010,
    18,
    (x, r) => 26 + ((x - 640) / 370) * 38 + (r - 0.5) * 22,
    (x) => ridgeY(x) + 6,
  ),
  ...scatterDistantTrees(13, 1210, 1480, 20, (_x, r) => 50 + r * 46, (x) => ridgeY(x) + 6),
];

const MID_FRONT_TREES = [
  ...scatterDistantTrees(
    21,
    -30,
    620,
    46,
    (_x, r) => 18 + r * 20,
    (x) => ridgeY(x) + 22,
    { includeSnowShade: true },
  ),
  ...scatterDistantTrees(
    22,
    700,
    1000,
    22,
    (x, r) => 40 + ((x - 700) / 300) * 56 + (r - 0.5) * 18,
    (x) => ridgeY(x) + 22,
    { includeSnowShade: true },
  ),
  ...scatterDistantTrees(
    23,
    1224,
    1480,
    24,
    (_x, r) => 70 + r * 62,
    (x) => ridgeY(x) + 22,
    { includeSnowShade: true },
  ),
];

/* ------------------------------------------------------------------ */
/* Layer 3 — snowy clearing + static cabin structure                   */
/* ------------------------------------------------------------------ */

const SLOPE = pts([
  [-60, 388], [240, 382], [520, 376], [760, 360], [900, 342], [990, 322],
  [1060, 310], [1120, 304], [1190, 302], [1240, 308], [1340, 330], [1500, 338],
]);
const SLOPE_TOP = `M${P(SLOPE[0])}${smoothThrough(SLOPE)}`;
const SLOPE_BODY = `${SLOPE_TOP}L1500 440L-60 440Z`;

const CLEARING_TREES = (() => {
  const rand = rng(31);
  return [
    { x: 976, y: 330, h: 74, w: 32 },
    { x: 1216, y: 318, h: 88, w: 36 },
    { x: 1240, y: 324, h: 56, w: 25 },
  ].map((t) => buildSpruce({ ...t, tiers: 7, jitter: 0.16, snow: 2 }, rand));
})();

const FRONT_SIDING = (() => {
  let d = "";
  for (let y = 220; y <= 312; y += 6) {
    const half = y >= 264 ? 42 : (42 * (y - 214)) / 50;
    d += `M${f(1094 - half)} ${y}H${f(1094 + half)}`;
  }
  return d;
})();

const SIDE_SIDING = (() => {
  let d = "";
  for (let y = 270; y <= 312; y += 6) d += `M1136 ${y}L1176 ${y - 12}`;
  return d;
})();

const LOG_CORNERS = (() => {
  const out = [];
  for (let y = 268; y <= 312; y += 6) {
    out.push({ x: 1049, y: y - 2.2 });
    out.push({ x: 1133, y: y - 2.2 });
    if (y - 12 > 258) out.push({ x: 1173, y: y - 14.2 });
  }
  return out;
})();

const STACKED_LOGS = (() => {
  let ends = "";
  let rings = "";
  const r = 2.7;
  const rows = [313, 308, 303, 298, 293];
  rows.forEach((cy, row) => {
    const offset = row % 2 ? 2.7 : 0;
    for (let cx = 1023 + offset; cx <= 1049; cx += 5.4) {
      const roofY = 270 + ((1052 - cx) * 16) / 36;
      if (cy - r < roofY + 3) continue;
      ends += `M${f(cx - r)} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0`;
      rings += `M${f(cx - 1.1)} ${cy}a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0 -2.2 0`;
    }
  });
  return { ends, rings };
})();

const ICICLES = (() => {
  const lens = [5, 3, 7, 4, 6, 3, 5, 4];
  let d = "";
  lens.forEach((len, i) => {
    const x = 1153 + i * 4.6;
    const y = 273.4 - (x - 1150) * 0.3;
    d += `M${f(x - 1.1)} ${f(y)}L${f(x + 1.1)} ${f(y - 0.3)}L${f(x + 0.1)} ${f(y + len)}Z`;
  });
  return d;
})();

const CHIMNEY_STONES =
  "M1126 186H1140M1126 194H1140M1126 202H1140M1126 210H1140" +
  "M1131 178V186M1136 186V194M1130 194V202M1135 202V210M1132 210V218";

/* ------------------------------------------------------------------ */
/* Layers 4 & 5 — foreground spruces                                   */
/* ------------------------------------------------------------------ */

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

function renderMergedTreeBand(trees, fill, shade, snow, snowOpacity) {
  const body = trees.map((t) => t.body).join("");
  const shadeD = trees.map((t) => t.shade).join("");
  const snowLit = trees.map((t) => t.snowLit).join("");
  const snowShade = trees.map((t) => t.snowShade).join("");
  const snowShadeOpacity = Number((snowOpacity * 0.45).toFixed(4));

  const out = [];
  if (body) out.push(`<path d="${body}" fill="${fill}"/>`);
  if (shadeD) out.push(`<path d="${shadeD}" fill="${shade}" opacity="0.75"/>`);
  if (snowLit) out.push(`<path d="${snowLit}" fill="${snow}" opacity="${snowOpacity}"/>`);
  if (snowShade) out.push(`<path d="${snowShade}" fill="${snow}" opacity="${snowShadeOpacity}"/>`);
  return out.join("");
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

  const farMountains = wrapSvg(
    [
      `<defs>`,
      `<linearGradient id="boreal-far-back" x1="0" y1="150" x2="0" y2="380" gradientUnits="userSpaceOnUse">`,
      `<stop offset="0" stop-color="${p.farBack}"/>`,
      `<stop offset="1" stop-color="${p.farBackShade}"/>`,
      `</linearGradient>`,
      `<linearGradient id="boreal-far-front" x1="0" y1="236" x2="0" y2="400" gradientUnits="userSpaceOnUse">`,
      `<stop offset="0" stop-color="${p.farFront}"/>`,
      `<stop offset="1" stop-color="${p.farFrontShade}"/>`,
      `</linearGradient>`,
      `<linearGradient id="boreal-far-haze" x1="0" y1="230" x2="0" y2="420" gradientUnits="userSpaceOnUse">`,
      `<stop offset="0" stop-color="${p.haze}" stop-opacity="0"/>`,
      `<stop offset="0.6" stop-color="${p.haze}" stop-opacity="0.6"/>`,
      `<stop offset="1" stop-color="${p.haze}" stop-opacity="0.7"/>`,
      `</linearGradient>`,
      `</defs>`,
      `<path d="${BACK_GEO.body}" fill="url(#boreal-far-back)"/>`,
      `<path d="${BACK_GEO.caps}" fill="${p.farSnow}" opacity="0.5"/>`,
      `<path d="${BACK_GEO.facets}" fill="${p.farBackShade}" opacity="0.5"/>`,
      `<path d="${FRONT_GEO.body}" fill="url(#boreal-far-front)"/>`,
      `<path d="${FRONT_GEO.caps}" fill="${p.farSnow}" opacity="0.62"/>`,
      `<path d="${FRONT_GEO.facets}" fill="${p.farFrontShade}" opacity="0.55"/>`,
      `<rect x="-200" y="230" width="1840" height="220" fill="url(#boreal-far-haze)"/>`,
    ].join(""),
  );

  const midForestTrees = wrapSvg(
    [
      `<defs>`,
      `<linearGradient id="boreal-mid-ridge" x1="0" y1="286" x2="0" y2="400" gradientUnits="userSpaceOnUse">`,
      `<stop offset="0" stop-color="${p.ridgeTop}"/>`,
      `<stop offset="0.45" stop-color="${p.snowMid}"/>`,
      `<stop offset="1" stop-color="${p.ridgeBottom}"/>`,
      `</linearGradient>`,
      `</defs>`,
      `<path d="${MID_RIDGE_BODY}" fill="url(#boreal-mid-ridge)"/>`,
      `<path d="${MID_RIDGE_TOP}" fill="none" stroke="${p.ridgeRim}" stroke-opacity="0.45" stroke-width="1.2"/>`,
      renderMergedTreeBand(MID_BACK_TREES, p.treeBack, p.treeBackShade, p.treeSnow, 0.55),
      renderMergedTreeBand(MID_FRONT_TREES, p.treeFront, p.treeFrontShade, p.treeSnow, 0.7),
    ].join(""),
  );

  const cabinClearing = wrapSvg(
    [
      `<defs>`,
      `<linearGradient id="boreal-cabin-snow" x1="0" y1="300" x2="0" y2="420" gradientUnits="userSpaceOnUse">`,
      `<stop offset="0" stop-color="${p.snowTop}"/>`,
      `<stop offset="0.38" stop-color="${p.snowMid}"/>`,
      `<stop offset="0.78" stop-color="${p.snowLow}"/>`,
      `<stop offset="1" stop-color="${p.ground}"/>`,
      `</linearGradient>`,
      `<linearGradient id="boreal-cabin-drift" x1="0" y1="304" x2="0" y2="332" gradientUnits="userSpaceOnUse">`,
      `<stop offset="0" stop-color="${p.snowRim}" stop-opacity="0.95"/>`,
      `<stop offset="0.45" stop-color="${p.snowTop}" stop-opacity="0.8"/>`,
      `<stop offset="1" stop-color="${p.snowTop}" stop-opacity="0"/>`,
      `</linearGradient>`,
      `<linearGradient id="boreal-cabin-roof" x1="1100" y1="190" x2="1170" y2="272" gradientUnits="userSpaceOnUse">`,
      `<stop offset="0" stop-color="${p.roofSnowTop}"/>`,
      `<stop offset="1" stop-color="${p.roofSnowBottom}"/>`,
      `</linearGradient>`,
      `</defs>`,
      `<path d="${SLOPE_BODY}" fill="url(#boreal-cabin-snow)"/>`,
      `<path d="${SLOPE_TOP}" fill="none" stroke="${p.snowRim}" stroke-opacity="0.55" stroke-width="1.5"/>`,
      `<g fill="${p.snowShadow}">`,
      `<path d="M600 386C660 378 720 378 770 384C720 383 660 384 600 386Z" opacity="0.5"/>`,
      `<path d="M820 372C880 362 940 364 984 372C940 370 880 370 820 372Z" opacity="0.55"/>`,
      `<path d="M1196 336C1240 326 1290 330 1330 340C1290 336 1240 334 1196 336Z" opacity="0.5"/>`,
      `<path d="M300 396C380 390 450 391 500 396C450 395 380 395 300 396Z" opacity="0.4"/>`,
      `</g>`,
      `<g fill="none" stroke="${p.snowRim}" stroke-opacity="0.18" stroke-width="0.8" stroke-linecap="round">`,
      `<path d="M700 372C740 368 790 368 830 371"/>`,
      `<path d="M1250 322C1280 318 1310 320 1336 326"/>`,
      `<path d="M880 352C910 348 940 348 962 351"/>`,
      `</g>`,
      `<path d="M1086 318C1070 340 1030 352 1000 372C975 390 960 404 950 426L990 426C996 404 1010 390 1030 376C1060 356 1096 340 1102 318Z" fill="${p.snowShadow}" opacity="0.32"/>`,
      ...CLEARING_TREES.map((g) =>
        renderTree(g, p.treeFront, p.treeFrontShade, p.treeSnow, 0.8),
      ),
      `<g>`,
      `<path d="M1016 285L1052 270V316H1016Z" fill="${RECESS}"/>`,
      `<path d="${STACKED_LOGS.ends}" fill="${LOG_END}"/>`,
      `<path d="${STACKED_LOGS.rings}" fill="${LOG_RING}" opacity="0.7"/>`,
      `<rect x="1014.5" y="283" width="3" height="33" fill="${WOOD_DARK}"/>`,
      `<path d="M1054 266V271L1012 289L1008 287Z" fill="${WOOD_DARK}"/>`,
      `<path d="M1005 286.5Q1005 281 1011 280L1054 261.5L1055 267L1012 286Q1008 288.5 1005 286.5Z" fill="url(#boreal-cabin-roof)"/>`,
      `<path d="M1011 289L1013 294L1015 288.4ZM1022 285L1023.6 290L1025 284.6ZM1036 279L1037.4 283L1038.8 278.4Z" fill="${p.icicle}" opacity="0.75"/>`,
      `<rect x="996" y="310" width="10" height="8" rx="1" fill="${WOOD}"/>`,
      `<ellipse cx="1001" cy="310" rx="5" ry="1.6" fill="${WOOD_LIGHT}"/>`,
      `<path d="M1001 310L1007 300" stroke="${WOOD_LIGHT}" stroke-width="1.2" stroke-linecap="round"/>`,
      `<path d="M1005.4 299.4L1009.6 301.2L1008.6 303.6L1005 302Z" fill="${STONE}"/>`,
      `<path d="M1136 316V264L1176 252V304Z" fill="${WOOD_SHADE}"/>`,
      `<path d="${SIDE_SIDING}" stroke="#000" stroke-opacity="0.3" stroke-width="0.8"/>`,
      `<path d="M1146 275L1164 269.6V289.6L1146 295Z" fill="${WOOD_LIGHT}" opacity="0.75"/>`,
      `<path d="M1052 316V264L1094 214L1136 264V316Z" fill="${WOOD}"/>`,
      `<path d="${FRONT_SIDING}" stroke="${WOOD_DARK}" stroke-opacity="0.7" stroke-width="0.9"/>`,
      `<path d="M1052 264L1094 214L1136 264V271.5L1094 222L1052 271.5Z" fill="#000" opacity="0.4"/>`,
      ...LOG_CORNERS.map(
        (c) => `<rect x="${c.x}" y="${c.y}" width="6" height="4.4" rx="2.2" fill="${WOOD_LIGHT}"/>`,
      ),
      `<rect x="1084" y="226" width="20" height="26" fill="${WOOD_LIGHT}"/>`,
      `<rect x="1056" y="282" width="20" height="20" fill="${WOOD_LIGHT}"/>`,
      `<rect x="1112" y="282" width="20" height="20" fill="${WOOD_LIGHT}"/>`,
      `<rect x="1084" y="282" width="20" height="34" fill="${WOOD_LIGHT}"/>`,
      `<rect x="1086" y="284" width="16" height="32" fill="${WOOD}"/>`,
      `<path d="M1090 284V316M1094 296V316M1098 284V316" stroke="${WOOD_DARK}" stroke-width="0.8"/>`,
      `<circle cx="1099.6" cy="303" r="0.9" fill="#e9c46a"/>`,
      `<g fill="${p.snowTop}">`,
      `<rect x="1054" y="301" width="24" height="3" rx="1.5"/>`,
      `<rect x="1110" y="301" width="24" height="3" rx="1.5"/>`,
      `<rect x="1082.5" y="251" width="23" height="2.6" rx="1.3"/>`,
      `</g>`,
      `<path d="M1093 203L1134 190L1188 260L1135 272Z" fill="${WOOD_DARK}"/>`,
      `<path d="M1042 272L1094 204L1148 272H1139L1094 212L1049 272Z" fill="${WOOD_DARK}"/>`,
      `<path d="M1093.5 196L1134 186L1190 258L1147 272L1093.5 203Z" fill="url(#boreal-cabin-roof)"/>`,
      `<path d="M1104 214L1144 202M1114 230L1154 218M1126 246L1166 234" stroke="${p.roofSnowBottom}" stroke-opacity="0.4" stroke-width="0.8"/>`,
      `<path d="M1146 270L1190 257.5L1191 263Q1186 266 1182 264Q1177 268 1172 266.5Q1166 270.5 1161 268.8Q1155 273.5 1148 272.6Z" fill="${p.roofSnowBottom}"/>`,
      `<path d="${ICICLES}" fill="${p.icicle}" opacity="0.8"/>`,
      `<path d="M1036 272Q1036 266 1041 265L1094 196L1094 203.5L1044 270Q1040 273.5 1036 272Z" fill="url(#boreal-cabin-roof)"/>`,
      `<path d="M1094 196L1134 186" stroke="#f8fbff" stroke-opacity="0.85" stroke-width="1.5" stroke-linecap="round"/>`,
      `<path d="M1041 265L1094 196" stroke="#f8fbff" stroke-opacity="0.55" stroke-width="1" stroke-linecap="round"/>`,
      `<path d="M1140 178L1145 176.5V217L1140 220Z" fill="${STONE_DARK}"/>`,
      `<rect x="1126" y="178" width="14" height="42" fill="${STONE}"/>`,
      `<path d="${CHIMNEY_STONES}" stroke="${STONE_DARK}" stroke-width="0.8"/>`,
      `<rect x="1124" y="175.5" width="23" height="4" fill="${STONE_DARK}"/>`,
      `<path d="M1123 176.5Q1125 170 1135 170Q1146 170 1148 175.5Z" fill="${p.roofSnowTop}"/>`,
      `<path d="M1122 219Q1133 212 1147 214L1148 220Q1134 224 1121 223Z" fill="url(#boreal-cabin-roof)"/>`,
      `<path d="M1076 272H1112L1114 279H1074Z" fill="${WOOD_DARK}"/>`,
      `<path d="M1073 273Q1076 267.5 1094 267.5Q1112 267.5 1115 273Z" fill="${p.roofSnowTop}"/>`,
      `<rect x="1077" y="279" width="2.2" height="37" fill="${WOOD_LIGHT}"/>`,
      `<rect x="1108.8" y="279" width="2.2" height="37" fill="${WOOD_LIGHT}"/>`,
      `<rect x="1078" y="314" width="32" height="4" fill="${WOOD_LIGHT}"/>`,
      `<path d="M1105 279V283" stroke="${WOOD_DARK}" stroke-width="0.8"/>`,
      `<rect x="1102.5" y="282.4" width="5" height="1.4" fill="${WOOD_DARK}"/>`,
      `<path d="M1134 319Q1156 309 1180 305.5L1182 312Q1158 318 1134 322Z" fill="url(#boreal-cabin-drift)"/>`,
      `<path d="M982 329C996 322 1014 313 1034 315C1052 316 1068 313 1088 316C1108 319 1126 315 1146 312C1166 309 1184 307 1198 310C1212 313 1222 320 1236 329C1164 335 1054 335 982 329Z" fill="url(#boreal-cabin-drift)"/>`,
      `<path d="M994 323C1010 315 1024 314 1044 315C1068 314 1094 318 1120 315C1146 312 1172 308 1192 309C1206 310 1216 316 1226 323" fill="none" stroke="${p.snowRim}" stroke-opacity="0.62" stroke-width="1" stroke-linecap="round"/>`,
      `</g>`,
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
    "far-mountains.svg": farMountains,
    "mid-forest-trees.svg": midForestTrees,
    "cabin-clearing.svg": cabinClearing,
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
