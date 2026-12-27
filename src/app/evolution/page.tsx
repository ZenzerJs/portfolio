import type { Metadata } from "next";
import { Navigation } from "@/components/winter/Navigation";
import { ProjectSky } from "@/components/winter/ProjectSky";
import { Valley } from "@/components/winter/Valley";
import { Timeline } from "./Timeline";
import "./evolution.css";

export const metadata: Metadata = {
  title: "Portfolio evolution",
  description:
    "Five versions of Jayden Saha’s portfolio, from the first gray aurora to the winter cabin.",
  alternates: { canonical: "/evolution" },
  robots: { index: false, follow: false },
  openGraph: {
    title: "The hidden trail | Jayden Saha",
    description: "Five stops along the way to the cabin.",
    url: "/evolution",
  },
};

export default function EvolutionPage() {
  return (
    <main id="main-content" className="evolution" tabIndex={-1}>
      <Navigation />
      <ProjectSky />
      <Valley index={5} />
      <Timeline />
    </main>
  );
}
