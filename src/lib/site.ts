export const siteUrl = new URL(
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://jaydens-dev-portfolio.vercel.app",
);

export const siteConfig = {
  name: "Jayden Saha",
  title: "Jayden Saha — Software Developer",
  description:
    "Software developer and computer science co-op student at Wilfrid Laurier University. Explore interactive projects in AI evaluation, local-first tools, financial ML and combinatorics.",
  url: siteUrl,
  locale: "en_CA",
  keywords: [
    "Jayden Saha",
    "computer science student",
    "software developer",
    "full-stack developer",
    "SWE intern",
    "AI systems",
    "LangGraph",
    "LangChain",
    "Ollama",
    "local LLMs",
    "Typst WASM",
    "n8n",
    "Trillium Health Partners",
    "Wilfrid Laurier University",
    "Python",
    "FastAPI",
    "Next.js",
    "TypeScript",
    "Prisma",
  ],
} as const;
