#!/usr/bin/env node
/**
 * Deterministically generates the static tech icon SVG sprite at
 * public/icons/tech-sprite.svg from the mapped simple-icons entries.
 *
 * Usage: node scripts/generate-tech-sprite.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  siCodemirror,
  siDocker,
  siFastapi,
  siFramer,
  siGit,
  siGithub,
  siGithubactions,
  siHtml5,
  siJavascript,
  siLangchain,
  siLinux,
  siMapbox,
  siMediapipe,
  siN8n,
  siNextdotjs,
  siNodedotjs,
  siOllama,
  siOpencv,
  siPostgresql,
  siPrisma,
  siPytest,
  siPython,
  siPytorch,
  siRadixui,
  siRailway,
  siReact,
  siScikitlearn,
  siSqlite,
  siSwift,
  siTailwindcss,
  siThreedotjs,
  siTypescript,
  siTypst,
  siVercel,
  siVitest,
  siVmware,
  siWebgl,
  siZod,
} from "simple-icons";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_FILE = path.resolve(__dirname, "..", "public", "icons", "tech-sprite.svg");

export const TECH_SPRITE_ICONS = [
  siCodemirror,
  siDocker,
  siFastapi,
  siFramer,
  siGit,
  siGithub,
  siGithubactions,
  siHtml5,
  siJavascript,
  siLangchain,
  siLinux,
  siMapbox,
  siMediapipe,
  siN8n,
  siNextdotjs,
  siNodedotjs,
  siOllama,
  siOpencv,
  siPostgresql,
  siPrisma,
  siPytest,
  siPython,
  siPytorch,
  siRadixui,
  siRailway,
  siReact,
  siScikitlearn,
  siSqlite,
  siSwift,
  siTailwindcss,
  siThreedotjs,
  siTypescript,
  siTypst,
  siVercel,
  siVitest,
  siVmware,
  siWebgl,
  siZod,
].sort((a, b) => a.slug.localeCompare(b.slug));

export function buildTechSpriteSvg() {
  const symbols = TECH_SPRITE_ICONS.map(
    (icon) =>
      `<symbol id="tech-icon-${icon.slug}" viewBox="0 0 24 24"><path d="${icon.path}"/></symbol>`,
  ).join("");

  return `<svg xmlns="http://www.w3.org/2000/svg"><defs>${symbols}</defs></svg>\n`;
}

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  const content = buildTechSpriteSvg();
  fs.writeFileSync(OUT_FILE, content, "utf8");
  console.log(
    `Generated ${path.relative(process.cwd(), OUT_FILE)} (${TECH_SPRITE_ICONS.length} symbols, ${content.length} B)`,
  );
}
