import { ViewTransition } from "react";
import type { Metadata } from "next";
import { projects, toProjectCardSummary } from "@/content/projects";
import { ProjectCard } from "@/components/ProjectCard";
import {
  renderProjectTechTags,
  renderProjectVisualSlot,
} from "@/components/ProjectGrid";
import { ProjectTextRow } from "@/components/ProjectTextRow";
import {
  ProjectsFilter,
  type ProjectFilterItem,
} from "@/components/ProjectsFilter";
import { Footer } from "@/components/layout/Footer";
import { Navigation } from "@/components/winter/Navigation";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "Projects",
  description: "Browse all of Jayden Saha's projects, demos, and coursework.",
  alternates: {
    canonical: "/projects",
  },
  openGraph: {
    title: `Projects | ${siteConfig.name}`,
    description: "Browse all of Jayden Saha's projects, demos, and coursework.",
    url: new URL("/projects", siteConfig.url).toString(),
    siteName: siteConfig.name,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: `Projects | ${siteConfig.name}`,
    description: "Browse all of Jayden Saha's projects, demos, and coursework.",
  },
};

export default function ProjectsPage() {
  const summaries = projects.map(toProjectCardSummary);

  const filterItems: ProjectFilterItem[] = summaries.map((summary) => {
    const hasVisual = Boolean(summary.image || summary.diagram);

    return {
      slug: summary.slug,
      searchText: [summary.title, summary.oneLiner, summary.domain, ...summary.tags].join(" "),
      domain: summary.domain,
      hasVisual,
      node: hasVisual ? (
        <ProjectCard
          project={summary}
          headingAs="h2"
          visual={renderProjectVisualSlot(summary)}
          techTags={renderProjectTechTags(summary.tags, 3)}
        />
      ) : (
        <ProjectTextRow
          project={summary}
          techTags={renderProjectTechTags(summary.tags, 4, {
            compact: true,
          })}
        />
      ),
    };
  });

  return (
    <div className="site-page">
      <Navigation />

      <div className="site-shell">
        <ViewTransition
          enter={{
            "nav-forward": "nav-forward",
            "nav-back": "nav-back",
            default: "none",
          }}
          exit={{
            "nav-forward": "nav-forward",
            "nav-back": "nav-back",
            default: "none",
          }}
          default="none"
        >
          <main id="main-content" className="flex-1 pb-20 pt-20 lg:pt-12">
            <div className="page-container">
              <SectionHeader
                as="h1"
                title="Projects"
                subtitle="Explore my software, research and computer science coursework."
              />
              <ProjectsFilter items={filterItems} />
            </div>
          </main>
        </ViewTransition>

        <Footer />
      </div>
    </div>
  );
}
