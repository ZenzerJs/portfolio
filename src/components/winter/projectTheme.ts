import type { Project } from "@/content/projects";
import { studies, sideDemos } from "./demos";

const themes = {
  "AI Systems": "ai-lab",
  "Spatial & ML": "ripple",
  "Full-Stack": "resumeforge",
  Research: "open-math-lab",
  "Developer Tools": "side",
  Coursework: "ripple",
};

export function projectTheme({
  slug,
  domain,
}: Pick<Project, "slug" | "domain">) {
  if (studies.some((d) => d.slug === slug)) return "vista-" + slug;
  if (sideDemos.some((d) => d.slug === slug)) return "vista-side";
  return "vista-" + themes[domain];
}
