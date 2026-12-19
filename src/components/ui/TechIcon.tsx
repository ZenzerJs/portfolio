import {
  Activity,
  Code2,
  Cpu,
  Database,
  Layers,
  Server,
  ShieldCheck,
  Sparkles,
  Terminal,
} from "lucide-react";

export const TECH_ICON_SPRITE_PATH = "/icons/tech-sprite.svg";

export interface TechIconMeta {
  readonly slug: string;
  readonly hex: string;
}

export interface TechIconInfo {
  matched: boolean;
  slug?: string;
  path?: string;
  color: string;
}

const ICONS = {
  codemirror: { slug: "codemirror", hex: "D30707" },
  docker: { slug: "docker", hex: "2496ED" },
  fastapi: { slug: "fastapi", hex: "009688" },
  framer: { slug: "framer", hex: "0055FF" },
  git: { slug: "git", hex: "F03C2E" },
  github: { slug: "github", hex: "181717" },
  githubactions: { slug: "githubactions", hex: "2088FF" },
  html5: { slug: "html5", hex: "E34F26" },
  javascript: { slug: "javascript", hex: "F7DF1E" },
  langchain: { slug: "langchain", hex: "7FC8FF" },
  linux: { slug: "linux", hex: "FCC624" },
  mapbox: { slug: "mapbox", hex: "000000" },
  mediapipe: { slug: "mediapipe", hex: "0097A7" },
  n8n: { slug: "n8n", hex: "FF91AC" },
  nextdotjs: { slug: "nextdotjs", hex: "000000" },
  nodedotjs: { slug: "nodedotjs", hex: "5FA04E" },
  ollama: { slug: "ollama", hex: "000000" },
  opencv: { slug: "opencv", hex: "5C3EE8" },
  postgresql: { slug: "postgresql", hex: "4169E1" },
  prisma: { slug: "prisma", hex: "2D3748" },
  pytest: { slug: "pytest", hex: "0A9EDC" },
  python: { slug: "python", hex: "3776AB" },
  pytorch: { slug: "pytorch", hex: "EE4C2C" },
  radixui: { slug: "radixui", hex: "161618" },
  railway: { slug: "railway", hex: "0B0D0E" },
  react: { slug: "react", hex: "61DAFB" },
  scikitlearn: { slug: "scikitlearn", hex: "F7931E" },
  sqlite: { slug: "sqlite", hex: "003B57" },
  swift: { slug: "swift", hex: "F05138" },
  tailwindcss: { slug: "tailwindcss", hex: "06B6D4" },
  threedotjs: { slug: "threedotjs", hex: "000000" },
  typescript: { slug: "typescript", hex: "3178C6" },
  typst: { slug: "typst", hex: "239DAD" },
  vercel: { slug: "vercel", hex: "000000" },
  vitest: { slug: "vitest", hex: "00FF74" },
  vmware: { slug: "vmware", hex: "607078" },
  webgl: { slug: "webgl", hex: "990000" },
  zod: { slug: "zod", hex: "408AFF" },
} as const satisfies Record<string, TechIconMeta>;

const ICON_MAP: Record<string, TechIconMeta> = {
  typescript: ICONS.typescript,
  ts: ICONS.typescript,
  python: ICONS.python,
  javascript: ICONS.javascript,
  js: ICONS.javascript,
  swift: ICONS.swift,
  "next.js": ICONS.nextdotjs,
  nextjs: ICONS.nextdotjs,
  "next.js 15": ICONS.nextdotjs,
  "next.js 16": ICONS.nextdotjs,
  react: ICONS.react,
  "react 19": ICONS.react,
  fastapi: ICONS.fastapi,
  "tailwind css": ICONS.tailwindcss,
  tailwindcss: ICONS.tailwindcss,
  tailwind: ICONS.tailwindcss,
  "radix ui": ICONS.radixui,
  radix: ICONS.radixui,
  framer: ICONS.framer,
  "framer motion": ICONS.framer,
  motion: ICONS.framer,
  zod: ICONS.zod,
  mapbox: ICONS.mapbox,
  "mapbox gl js": ICONS.mapbox,
  webgl: ICONS.webgl,
  codemirror: ICONS.codemirror,
  "codemirror 6": ICONS.codemirror,
  typst: ICONS.typst,
  "typst wasm": ICONS.typst,
  prisma: ICONS.prisma,
  sqlite: ICONS.sqlite,
  postgresql: ICONS.postgresql,
  postgres: ICONS.postgresql,
  n8n: ICONS.n8n,
  vitest: ICONS.vitest,
  docker: ICONS.docker,
  git: ICONS.git,
  github: ICONS.github,
  "github pages": ICONS.github,
  "github actions": ICONS.githubactions,
  vercel: ICONS.vercel,
  railway: ICONS.railway,
  pytorch: ICONS.pytorch,
  "scikit-learn": ICONS.scikitlearn,
  sklearn: ICONS.scikitlearn,
  ollama: ICONS.ollama,
  langchain: ICONS.langchain,
  langgraph: ICONS.langchain,
  mediapipe: ICONS.mediapipe,
  "mediapipe vision": ICONS.mediapipe,
  "mediapipe wasm": ICONS.mediapipe,
  opencv: ICONS.opencv,
  linux: ICONS.linux,
  vmware: ICONS.vmware,
  pytest: ICONS.pytest,
  html5: ICONS.html5,
  "html/css": ICONS.html5,
  html: ICONS.html5,
  "node.js": ICONS.nodedotjs,
  nodejs: ICONS.nodedotjs,
  "three.js": ICONS.threedotjs,
  threejs: ICONS.threedotjs,
};

export function getMappedTechIcons(): readonly TechIconMeta[] {
  const unique = new Map<string, TechIconMeta>();
  for (const icon of Object.values(ICON_MAP)) {
    if (!unique.has(icon.slug)) {
      unique.set(icon.slug, icon);
    }
  }
  return Array.from(unique.values()).sort((a, b) =>
    a.slug.localeCompare(b.slug),
  );
}

function getSafeDarkSkyColor(hex: string): string {
  const clean = hex.replace(/^#/, "");
  if (clean.length !== 6) return "#e2e8f0";
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
  return luminance < 90 ? "#e2e8f0" : `#${clean}`;
}

export function getTechIconInfo(name: string): TechIconInfo {
  const normalized = name.trim().toLowerCase();
  const icon = ICON_MAP[normalized];
  if (!icon) {
    return { matched: false, color: "#e2e8f0" };
  }
  return {
    matched: true,
    slug: icon.slug,
    path: `${TECH_ICON_SPRITE_PATH}#tech-icon-${icon.slug}`,
    color: getSafeDarkSkyColor(icon.hex),
  };
}

function renderFallbackIcon(
  name: string,
  size: number,
  className: string,
): React.JSX.Element {
  const n = name.trim().toLowerCase();
  const iconClass = `shrink-0 text-accent/85 ${className}`.trim();
  const props = { size, "aria-hidden": true as const, className: iconClass };

  if (/(active directory|rbac|security|auth)/.test(n)) {
    return <ShieldCheck {...props} />;
  }
  if (/(sql|database|backup|veeam)/.test(n)) {
    return <Database {...props} />;
  }
  if (/(server|dctrack|power iq|data center|infra)/.test(n)) {
    return <Server {...props} />;
  }
  if (/(llm|ai|groq|agent|inference)/.test(n)) {
    return <Sparkles {...props} />;
  }
  if (/(telemetry|time-series|ml|analytics)/.test(n)) {
    return <Activity {...props} />;
  }
  if (/(cli|api|rest|playwright|terminal)/.test(n)) {
    return <Terminal {...props} />;
  }
  if (/(cpu|hardware|wasm)/.test(n)) {
    return <Cpu {...props} />;
  }
  if (/(java|svg|code)/.test(n)) {
    return <Code2 {...props} />;
  }
  return <Layers {...props} />;
}

export function TechIcon({
  name,
  size = 14,
  className = "",
}: {
  name: string;
  size?: number;
  className?: string;
}): React.JSX.Element {
  const info = getTechIconInfo(name);

  if (info.matched && info.slug) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill={info.color}
        aria-hidden="true"
        className={`shrink-0 ${className}`.trim()}
      >
        <use href={`${TECH_ICON_SPRITE_PATH}#tech-icon-${info.slug}`} />
      </svg>
    );
  }

  return renderFallbackIcon(name, size, className);
}
