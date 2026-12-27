// Captures are tied to these revisions, even as the live portfolio changes.
export const versions = [
  {
    date: "Feb 19",
    title: "The first",
    accent: "glow",
    projects: 6,
    commit: "e3d0597015c3d8037864893eb163c7185110f5ea",
    story:
      "I had a WebGL aurora on day one. I picked three shades of gray for it, so the brightest thing on the page was a little green dot.",
    work: "I had three featured projects and a two-column grid. One of the projects was the portfolio itself.",
  },
  {
    date: "Jun 15",
    title: "A sky of",
    accent: "stars",
    projects: 8,
    commit: "6c2951cac51b562507b36f229522a4fed9c4fd33",
    story:
      "I gave the night sky some color. Stars connected as the cursor moved, my name split across two lines, and the menu moved to the left.",
    work: "ML Stock Simulator and Omni Architect shared the top row. I started labeling what had shipped and what I was still building.",
  },
  {
    date: "Aug 27",
    title: "Under the",
    accent: "hood",
    projects: 14,
    commit: "b10ad3d2da04b2112f135d90d028b3db333ace5d",
    story:
      "I kept the stars and added a way to inspect six systems side by side. I even built a tiny CRT television for a project demo.",
    work: "The clinical license tracker and ResumeForge took the front row. I wanted people to see how I handled sensitive data and checked résumé claims.",
    systems:
      "One table held six projects. You could filter by field and dig into the design decisions and tests behind each one.",
  },
  {
    date: "Nov 19",
    title: "The first",
    accent: "cabin",
    projects: 16,
    commit: "dac3caa75245b55782cc1a013965b96aac1ed45e",
    story:
      "I tucked a cabin under the mountains and put the weather controls in the sidebar. On a phone, you had to scroll to find the cabin.",
    work: "I drew the clinical license workflow and brought screenshots into the project cards. You could finally see the tools before opening them.",
  },
  {
    date: "Dec 27",
    title: "Deep",
    accent: "winter",
    projects: 18,
    commit: "767a712070c9eb78dcd83b0a9f2cf3ba112ea737",
    story:
      "I moved the cabin closer, rebuilt the sky in Three.js and cut the introduction to one sentence. Now you can see the whole scene on a phone.",
    work: "Eight demos became a trail through the snow. You could challenge a résumé edit, solve a graph puzzle or watch my tech stack fall into place.",
  },
];

export type Device = "desktop" | "phone";
export type Section = "home" | "work" | "systems";

export function capture(version: number, device: Device, section: Section) {
  return `/evolution/v${version}-${device}-${section}.webp`;
}
