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
import { archiveOrder, demos } from "@/components/winter/demos";
import { DemoArt } from "@/components/winter/DemoArt";
import { ProjectSky } from "@/components/winter/ProjectSky";
import { Snowflake } from "lucide-react";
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
    images: [
      {
        url: "/projects/opengraph-image",
        width: 1200,
        height: 630,
        alt: `Project archive | ${siteConfig.name}`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `Projects | ${siteConfig.name}`,
    description: "Browse all of Jayden Saha's projects, demos, and coursework.",
    images: ["/projects/opengraph-image"],
  },
};

export default function ProjectsPage() {
  const summaries = projects.map(toProjectCardSummary).sort(archiveOrder);

  const filterItems: ProjectFilterItem[] = summaries.map((summary, index) => {
    const demo = demos.find((d) => d.slug === summary.slug);
    const hasVisual = Boolean(demo || summary.image || summary.diagram);

    return {
      slug: summary.slug,
      searchText: [
        summary.title,
        summary.oneLiner,
        summary.domain,
        ...summary.tags,
      ].join(" "),
      domain: summary.domain,
      hasVisual,
      node: hasVisual ? (
        <ProjectCard
          project={summary}
          visual={
            renderProjectVisualSlot(summary, { priority: index < 2 }) ?? (
              <DemoArt slug={summary.slug} />
            )
          }
          demoAction={demo?.action}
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
    <div className="site-page winter-pages archive">
      <link
        rel="preload"
        as="image"
        href="/winter/portrait.webp"
        media="(max-aspect-ratio: 11/10)"
        fetchPriority="high"
      />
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
          <main id="main-content" className="flex-1">
            <header className="archive-heading">
              <ProjectSky cabin />
              <div className="project-wrap">
                <div className="project-label">
                  <Snowflake size={16} aria-hidden="true" /> {projects.length}{" "}
                  projects · {demos.length} interactive demos
                </div>
                <h1>
                  Project <i>archive</i>
                </h1>
                <p>
                  Software, research and coursework. Try a demo or explore how I
                  built each project.
                </p>
              </div>
            </header>
            <div className="project-wrap archive-catalog">
              <ProjectsFilter items={filterItems} />
            </div>
          </main>
        </ViewTransition>

        <Footer />
      </div>
    </div>
  );
}
