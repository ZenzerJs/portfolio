// SVG artwork is baked into transparent planes, avoiding thousands of live DOM paths.
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
await mkdir("public/winter", { recursive: true });
let seed = 408;
const r = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
async function landscape() {
  let s = "<defs>";
  for (let [id, a, b] of [
    ["ice", "#8abed4", "#1a3455"],
    ["wood", "#271d25", "#582c24"],
    ["pane", "#fa833b", "#ffefa5"],
    ["roof", "#bedfea", "#5382ad"],
  ]) {
    s +=
      '<linearGradient id="' +
      id +
      '" x2="0" y2="1"><stop stop-color="' +
      a +
      '"/><stop offset="1" stop-color="' +
      b +
      '"/></linearGradient>';
  }
  s +=
    '<radialGradient id="glow"><stop stop-color="#ffb751" stop-opacity=".85"/><stop offset="1" stop-color="#ff8844" stop-opacity="0"/></radialGradient></defs>';
  const defs = s;
  const layer = async (name) => {
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="3300" height="1290" viewBox="-500 209 2200 860">' +
      s +
      "</svg>";
    await sharp(Buffer.from(svg))
      .webp({ quality: 94, effort: 5 })
      .toFile("public/winter/" + name + ".webp");
    await sharp(Buffer.from(svg))
      .resize(1760)
      .webp({ quality: 92 })
      .toFile("public/winter/" + name + "-small.webp");
    s = defs;
  };
  function path(d, f, l = "none", w = 1) {
    s +=
      '<path d="' +
      d +
      '" fill="' +
      f +
      '" stroke="' +
      l +
      '" stroke-width="' +
      w +
      '"/>';
  }
  function rect(x, y, w, h, f) {
    s +=
      '<rect x="' +
      x +
      '" y="' +
      y +
      '" width="' +
      w +
      '" height="' +
      h +
      '" fill="' +
      f +
      '"/>';
  }
  function group(tr) {
    s += '<g transform="' + tr + '">';
  }
  function end() {
    s += "</g>";
  }
  function glow(x, y, w, h) {
    s +=
      '<ellipse cx="' +
      x +
      '" cy="' +
      y +
      '" rx="' +
      w +
      '" ry="' +
      h +
      '" fill="url(#glow)"/>';
  }
  function fir(x, y, h, f, light) {
    group("translate(" + x + " " + y + ") scale(" + h / 100 + ")");
    rect(-1, -92, 2, 92, f);
    let width = 13 + r() * 10;
    for (let k = 12; k >= 0; k--) {
      let d = "M0 " + (-100 + k * 6),
        w = ((k + 1) * width) / 13;
      for (let sign of [-1, 1]) {
        let y = -100 + k * 6;
        d +=
          "M0 " +
          y +
          " Q" +
          sign * w * 0.25 +
          " " +
          (y + 10) +
          " " +
          sign * w +
          " " +
          (y + 13 + r() * 7);
        for (let q = 6; q >= 0; q--)
          d += " L" + (sign * w * q) / 7 + " " + (y + 14 + q * 0.6 + r() * 5);
        d += "Z";
      }
      path(d, f);
      if (light && k % 2 === 0)
        path(
          "M0 " +
            (-99 + k * 6) +
            "q" +
            -w * 0.34 +
            " 11 " +
            -w +
            " 16l" +
            w * 0.86 +
            " -5Z",
          light,
        );
    }
    end();
  }
  for (let k = 0; k < 2; k++) {
    let y = (x) =>
      510 +
      Math.max(0, Math.min(75, (680 - x) * 0.25)) +
      k * 53 +
      Math.sin(x * 0.012 + k) * 38 +
      Math.cos(0.031 * x) * 16 +
      Math.sin(0.076 * x) * 7 -
      95 * Math.exp(-(((x - 1195) / 180) ** 2)) -
      55 * Math.exp(-(((x - 870) / 95) ** 2));
    let ridge = "";
    for (let x = -3100; x < 3100; x += 4)
      ridge += "L" + x + " " + (y(x) + r() * 5);
    path("M-3100 860" + ridge + "L3100 860Z", k ? "#234362" : "#476c88");
    for (let x = -320; x < 1800; x += 3) {
      let h = 10 + 18 * r() + Math.sin(0.045 * x) * 8 + 8 * Math.sin(0.16 * x);
      path(
        "M" +
          x +
          " " +
          (y(x) + 2) +
          "l-5 8 -" +
          h * 0.72 +
          " " +
          h +
          " 12 -12 3 6Z",
        k ? "#48718e" : "#82aec2",
      );
    }
  }
  for (let k = 0; k < 3; k++) {
    let y = (x) =>
      588 + k * 43 + Math.sin(x * 0.008 + k) * 24 + Math.cos(x * 0.014) * 12;
    let line = "M-300 850";
    for (let x = -300; x < 1820; x += 7 + k * 4) {
      line += "L" + x + " " + y(x);
      fir(
        x,
        y(x) + 5,
        15 + r() * (40 + k * 32),
        ["#1d3e57", "#102c45", "#0a2136"][k],
      );
    }
    path(line + "L1820 850Z", ["#1d3e57", "#102c45", "#0a2136"][k]);
  }
  await layer("ridge");
  path(
    "M-300 635Q150 610 550 682T1110 627Q1300 592 1850 666V940H-300Z",
    "url(#ice)",
  );
  for (let i = 0; i < 21; i++) {
    let x = 715 + r() * 210;
    fir(x, 644 + r() * 16, 75 + r() * 140, "#0b2135", "#335473");
  }
  for (let i = 0; i < 16; i++)
    fir(
      1220 + r() * 210,
      623 + r() * 36,
      120 + r() * 225,
      "#091f34",
      "#31506e",
    );
  path(
    "M360 679Q868 654 1275 633L1540 753 596 765Q580 711 360 679Z",
    "#466589",
  );
  group("translate(1060 639)");
  glow(-12, 3, 218, 31);
  path("M-100 0V-84L-23 -184 55 -85V0Z", "url(#wood)");
  path("M55 0V-86L169 -99V-17Z", "#261e22");
  for (let j = 1; j < 12; j++)
    path("M-100 " + -j * 7 + "h155l114 -16", "none", "#130f1a", 2);
  path(
    "M-122 -77L-24 -196 93 -201 193 -96 65 -76 -24 -172 -106 -70Z",
    "#140e19",
  );
  path(
    "M-128 -81L-25 -206 92 -211 194 -101 67 -87 -25 -190 -118 -73Z",
    "url(#roof)",
  );
  path("M-128 -81L-25 -206 92 -211 98 -205 -20 -200 -122 -75Z", "#e2fbff");
  path("M-24 -198L68 -91 189 -103 84 -106Z", "#799dbb");
  path("M73 -165v-53l23 -1v52l-12 8Z", "#172437"); // Mortar and the snow lip on the chimney
  for (let j = 0; j < 8; j++)
    path("M73 " + (-216 + j * 6) + "h23", "none", "#35455b", 0.8);
  rect(70, -222, 29, 6, "#99bfd3");

  path("M-79 -80L-23 -160 32 -80Z", "url(#pane)", "#1a1019", 5);
  for (let j = -2; j <= 2; j++)
    rect(
      -25 + j * 16,
      -161 + Math.abs(j) * 23,
      4,
      83 - Math.abs(j) * 23,
      "#321f21",
    );
  rect(-60, -112, 72, 4, "#2a1c20");
  glow(-24, -93, 85, 67);
  for (let x of [-87, -4, 80, 133]) {
    let y = x > 0 ? -77 : -63;
    rect(x - 3, y - 3, 36, 46, "#160f16");
    rect(x, y, 30, 40, "url(#pane)");
    rect(x + 13, y, 3, 40, "#4c3020");
    rect(x, y + 19, 30, 3, "#4c3020");
    glow(x + 15, y + 20, 49, 49);
  }
  // Icicles taper under the eaves. Leave a clear margin around the door.
  for (let x = 67; x < 185; x += 3 + r() * 5) {
    let y = -87 - (x - 67) * 0.12;
    path("M" + x + " " + y + "l2 " + (2 + 10 * r()) + " 1 -12Z", "#bacfda");
  }
  rect(-44, -66, 32, 66, "#1c141b");
  rect(-39, -61, 22, 33, "url(#pane)");
  rect(-30, -61, 3, 33, "#4c3020");
  rect(-39, -44, 22, 3, "#4c3020");
  rect(-116, -76, 174, 6, "#21131a");
  rect(-114, -78, 172, 4, "#90aabe");
  for (let x of [-108, 44]) rect(x, -74, 7, 78, "#20161e");
  for (let x of [-111, 0]) {
    rect(x, -21, 60, 5, "#211824");
    rect(x, -24, 60, 3, "#abc5d8");
    for (let k = 0; k < 6; k++) rect(x + k * 11, -20, 3, 24, "#19131d");
  }
  rect(-118, 1, 182, 7, "#221e2a");
  for (let k = 0; k < 3; k++) {
    rect(-51 - k * 2, 4 + 5 * k, 47 + 4 * k, 5, "#31374b");
    rect(-51 - k * 2, 4 + 5 * k, 47 + 4 * k, 2, "#d7b193");
  }
  // Logs, axe cuts, door handle and porch lantern
  for (let j = 0; j < 4; j++)
    for (let k = 0; k < 6 - j; k++) {
      let x = 74 + k * 10 + j * 5,
        y = -9 - j * 8;
      s +=
        '<circle cx="' +
        x +
        '" cy="' +
        y +
        '" r="5" fill="#916045" stroke="#30202a" stroke-width="1.6"/>';
      path("M" + x + " " + y + "l3 -1", "none", "#4a2d32");
    }
  rect(-19, -26, 3, 3, "#ffc884");
  rect(-57, -54, 8, 12, "#ffcf75");
  glow(-54, -48, 23, 24);
  glow(-29, 16, 108, 15);
  end();
  path(
    "M-290 604Q140 563 467 693T1110 683Q1290 630 1770 675V1000H-290Z",
    "url(#ice)",
  );
  for (let j = 0; j < 34; j++) {
    let t = j / 34,
      x = 1035 + Math.sin(t * 4.4) * 85 - t * 145 + (j % 2 ? 5 : -5) * (1 + t),
      y = 660 + t * 74 + t * t * 128;
    path(
      "M" + x + " " + y + "l" + (4 + t * 9) + " -1 -2 " + (2 + t * 5) + "h-6Z",
      "#294263",
    );
  }
  for (let j = 0; j < 16; j++) {
    let x = r() * 450 - 65;
    fir(x, 723 + 64 * r(), 80 + r() * 170, "#081b2e", "#233d56");
  }
  await layer("lodge");
  path(
    "M-3400 790L-400 686Q20 557 486 750T1350 692L1900 639 3400 725V1050H-3400Z",
    "#102940",
  );
  for (let [x, y, h] of [
    [-2, 795, 365],
    [102, 768, 237],
    [595, 822, 125],
    [667, 810, 170],
    [740, 885, 214],
    [1336, 790, 282],
    [1410, 835, 482],
    [1463, 820, 321],
    [1550, 811, 430],
    [1600, 858, 304],
  ])
    fir(x, y, h, "#061525", "#1f3c57");

  await layer("pines");
}
await landscape();
// Render a still curtain for reduced motion and WebGL fallback.
for (const phone of [false, true]) {
  const W = phone ? 640 : 1440,
    H = phone ? 1050 : 800;
  let pixels = Buffer.alloc(W * H * 3);
  for (let x = 0; x < W; x++) {
    const u = x / W,
      a = phone ? u * 0.5 + 0.48 : u;
    for (let y = 0; y < H; y++) {
      const v = y / H,
        h = Math.min(1, v / 0.66);
      const rgb = [4 + 78 * h * h, 14 + 114 * h * h, 32 + 140 * h * h];
      for (let j = 0; j < 3; j++) {
        let t = a + (v - 0.4) * (u * 0.21 - 0.026);
        let edge =
          (phone ? 0.46 : 0.29) +
          0.1 * Math.sin(10 * t + Math.sin(15 * t) + j * 0.46) +
          0.08 * Math.sin(6 * t + j * 0.68) +
          0.009 * Math.sin(48 * t + j * 0.5) +
          0.007 * Math.sin(82 * t) +
          0.052 * j;
        const b = (edge - v) / (0.39 + 0.1 * Math.cos(t * 18));
        let intensity =
          Math.exp(-Math.abs(b) * (b < 0 ? 30 : 4.8)) *
          (0.39 +
            0.12 * Math.cos(50 * t) +
            0.07 * Math.sin(740 * t) +
            0.045 * Math.sin(1030 * t)) *
          Math.min(1, Math.max(0, (a - 0.16) * 2.9));
        let col =
          j === 2 ? [111, 80, 194] : j ? [46, 167, 178] : [95, 213, 156];
        for (let i = 0; i < 3; i++)
          rgb[i] += col[i] * intensity * (1 - rgb[i] / 255);
      }
      const star = r() > 0.99942 ? 160 * r() : 0;
      for (let i = 0; i < 3; i++)
        pixels[(y * W + x) * 3 + i] = Math.min(255, rgb[i] + star + 2 * r());
    }
  }
  await sharp(pixels, { raw: { width: W, height: H, channels: 3 } })
    .webp({ quality: 91 })
    .toFile("public/winter/" + (phone ? "portrait" : "sky") + ".webp");
}
// Use the same illustration for the social preview.
const planes = await Promise.all(
  ["ridge", "lodge", "pines"].map(async (name) => ({
    input: await sharp("public/winter/" + name + ".webp")
      .extract({ left: 840, top: 75, width: 1800, height: 945 })
      .resize(1200, 630)
      .png()
      .toBuffer(),
  })),
);
const background = await sharp("public/winter/sky.webp")
  .resize(1200, 630, { fit: "fill" })
  .composite(planes)
  .jpeg({ quality: 94 })
  .toBuffer();
await sharp(background)
  .composite([
    {
      input: Buffer.from(
        '<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="shade"><stop stop-color="#020b18" stop-opacity=".84"/><stop offset=".7" stop-color="#020b18" stop-opacity="0"/></linearGradient></defs><rect width="1200" height="630" fill="url(#shade)"/></svg>',
      ),
    },
  ])
  .jpeg({ quality: 93 })
  .toFile("public/winter/share.jpg");
