import type { ProjectDomain } from "@/content/projects";

export interface CommandPaletteProject {
  slug: string;
  title: string;
  metric: string;
  domain: ProjectDomain;
  tags: readonly string[];
}

export function toCommandPaletteProject(
  project: Pick<
    CommandPaletteProject,
    "slug" | "title" | "metric" | "domain" | "tags"
  >,
): CommandPaletteProject {
  return {
    slug: project.slug,
    title: project.title,
    metric: project.metric,
    domain: project.domain,
    tags: [...project.tags],
  };
}

export const commandPaletteProjects: readonly CommandPaletteProject[] = [
{
  "slug": "open-math-lab",
  "title": "Open Math Lab",
  "metric": "3 combinatorics studies",
  "domain": "Research",
  "tags": [
    "Lean 4",
    "Combinatorics",
    "LaTeX"
  ]
},
{
  "slug": "note-creator",
  "title": "NoteCreator",
  "metric": "Lecture notes to PDF",
  "domain": "Developer Tools",
  "tags": [
    "Python",
    "Typst",
    "Docker",
    "Anki"
  ]
},
  {
    slug: "clinical-license-tracker",
    title: "Clinical License Tracker",
    metric: "1,000+ licenses · On-prem",
    domain: "AI Systems",
    tags: [
      "Next.js",
      "TypeScript",
      "Prisma",
      "Ollama",
      "n8n",
      "Active Directory",
      "RBAC",
      "Vitest",
      "Playwright",
    ],
  },
  {
    slug: "resumeforge",
    title: "ResumeForge",
    metric: "resumeforge.studio",
    domain: "AI Systems",
    tags: [
      "Next.js",
      "TypeScript",
      "Prisma",
      "PostgreSQL",
      "Typst WASM",
      "Playwright",
      "Vitest",
      "Tailwind CSS",
    ],
  },
  {
    slug: "stock-analyst-agent",
    title: "AI Stock Analyst Agent",
    metric: "8-quarter SQLite cache · SEC citations",
    domain: "AI Systems",
    tags: [
      "Python",
      "FastAPI",
      "LangGraph",
      "React",
      "JavaScript",
      "Groq API",
      "Gemini API",
      "SQLite",
      "SEC EDGAR",
    ],
  },
  {
    slug: "wc26-travel-mapper",
    title: "WC26 Travel Mapper",
    metric: "16 host cities · 3 countries",
    domain: "Spatial & ML",
    tags: [
      "Next.js",
      "TypeScript",
      "Mapbox GL JS",
      "Tailwind CSS",
      "Foursquare API",
      "Skyscanner API",
      "Vercel",
    ],
  },
  {
    slug: "arcane-hand-casting",
    title: "Arcane Handcasting",
    metric: "Client WASM · MediaPipe",
    domain: "Spatial & ML",
    tags: [
      "Next.js",
      "TypeScript",
      "MediaPipe WASM",
      "PixiJS",
      "Matter.js",
      "Vitest",
      "WebGL",
    ],
  },
  {
    slug: "omni-architect",
    title: "OmniArchitect",
    metric: "DeepSeek-VL · LangGraph",
    domain: "AI Systems",
    tags: [
      "Python",
      "FastAPI",
      "DeepSeek-VL",
      "Groq API",
      "Next.js",
      "PyMuPDF",
      "JWT Auth",
    ],
  },
  {
    slug: "bespoke-creative-showcase",
    title: "Sia Creative Portfolio",
    metric: "Custom CRT console & orbit engine",
    domain: "Full-Stack",
    tags: [
      "Next.js 15",
      "React 19",
      "Tailwind CSS",
      "GSAP 3",
      "ScrollTrigger",
      "Lenis",
      "Vercel",
    ],
  },
  {
    slug: "ml-stock-simulator",
    title: "ML Stock Simulator",
    metric: "10-yr walk-forward backtests",
    domain: "Spatial & ML",
    tags: [
      "Python",
      "scikit-learn",
      "PyTorch",
      "Next.js",
      "Railway",
      "Time-Series ML",
    ],
  },
  {
    slug: "ripple",
    title: "Ripple",
    metric: "Financial ML Lab · Walk-Forward",
    domain: "Spatial & ML",
    tags: [
      "Python",
      "scikit-learn",
      "PyTorch",
      "Time-Series ML",
      "GitHub Pages",
    ],
  },
  {
    slug: "ai-lab",
    title: "Ai-Lab",
    metric: "Agent A/B Harness · Telemetry",
    domain: "AI Systems",
    tags: ["Python", "Pytest", "AI Agents", "Telemetry", "GitHub Pages"],
  },
  {
    slug: "stacktris",
    title: "Stacktris",
    metric: "Python CLI · SVG Boards",
    domain: "Developer Tools",
    tags: ["Python", "CLI", "SVG", "GitHub"],
  },
  {
    slug: "scholars-spark",
    title: "Scholars Spark",
    metric: "CEC Swift Certification · iOS",
    domain: "Full-Stack",
    tags: ["Swift", "Xcode", "iOS", "Local Persistence"],
  },
  {
    slug: "cp104-intro-programming",
    title: "CP104: Intro to Programming",
    metric: "9 assignments · 11 labs",
    domain: "Coursework",
    tags: ["Python", "Algorithms", "File I/O"],
  },
  {
    slug: "cp164-data-structures",
    title: "CP164: Data Structures & Algorithms",
    metric: "Custom ADTs · Python",
    domain: "Coursework",
    tags: ["Python", "Data Structures", "Algorithms", "OOP"],
  },
  {
    slug: "cp213-oop",
    title: "CP213: Object-Oriented Programming",
    metric: "In progress · Java OOP",
    domain: "Coursework",
    tags: ["Java", "OOP", "Design Patterns"],
  },
  {
    slug: "cp363-databases",
    title: "CP363: Database Management Systems",
    metric: "SQL · Relational Design",
    domain: "Coursework",
    tags: ["SQL", "Database Design", "Normalization"],
  },
];
