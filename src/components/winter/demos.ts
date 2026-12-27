import {
  Blocks,
  ChartNoAxesCombined,
  FilePenLine,
  Gauge,
  NotebookPen,
  Orbit,
  Plane,
  WandSparkles,
} from "lucide-react";

export const studies = [
  {
    slug: "resumeforge",
    title: "ResumeForge",
    action: "Check a résumé claim",
    icon: FilePenLine,
    color: "#ffca92",
  },
  {
    slug: "ai-lab",
    title: "Ai-Lab",
    action: "Compare two agent runs",
    icon: Gauge,
    color: "#d7b6ff",
  },
  {
    slug: "ripple",
    title: "Ripple",
    action: "Explore a market replay",
    icon: ChartNoAxesCombined,
    color: "#86ddff",
  },
  {
    slug: "open-math-lab",
    title: "Open Math Lab",
    action: "Solve a graph puzzle",
    icon: Orbit,
    color: "#98ffdb",
  },
];

export const sideDemos = [
  {
    slug: "arcane-hand-casting",
    title: "Arcane Handcasting",
    action: "Cast a spell",
    icon: WandSparkles,
    color: "#ffaf88",
  },
  {
    slug: "note-creator",
    title: "NoteCreator",
    action: "Flip study cards",
    icon: NotebookPen,
    color: "#bbcaff",
  },
  {
    slug: "stacktris",
    title: "Stacktris",
    action: "Watch the blocks fall",
    icon: Blocks,
    color: "#ffdc84",
  },
  {
    slug: "wc26-travel-mapper",
    title: "WC26 Travel Mapper",
    action: "Map a trip between cities",
    icon: Plane,
    color: "#79ebd2",
  },
];
export const demos = [...studies, ...sideDemos];

// Keep "Next project" in the same order as the unfiltered archive.
const order = new Map(demos.map((demo, index) => [demo.slug, index]));
function rank(project: { slug: string; image?: string; diagram?: string }) {
  return (
    order.get(project.slug) ??
    demos.length + (project.image || project.diagram ? 0 : 1)
  );
}
export function archiveOrder(
  a: Parameters<typeof rank>[0],
  b: Parameters<typeof rank>[0],
) {
  return rank(a) - rank(b);
}
