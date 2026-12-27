import { ProjectSky } from "./winter/ProjectSky";
import { projectTheme } from "./winter/projectTheme";
import { archiveOrder, demos, sideDemos } from "./winter/demos";
import { Valley } from "./winter/Valley";
import { Playground } from "@/components/winter/Playground";
import { Experiment } from "@/components/winter/Experiments";
import { ViewTransition } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ExternalLink, Github } from "lucide-react";
import {
  getAdjacentProjects,
  HOMEPAGE_SLUGS,
  projects,
  type Project,
} from "@/content/projects";
import { ProjectVisual } from "@/components/ProjectVisual";
import { Footer } from "@/components/layout/Footer";
import { Navigation } from "@/components/winter/Navigation";
import { ProjectAtmosphereSync } from "@/components/boreal/ProjectAtmosphereSync";
import { ProjectReadmePlate } from "@/components/case-studies/ProjectReadmePlate";
import { ProjectShowcaseStage } from "@/components/case-studies/ProjectShowcaseStage";
import { SlotRollText } from "@/components/ui/SlotRollText";

interface ProjectDetailProps {
  project: Project;
}

export function ProjectDetail({ project }: ProjectDetailProps) {
  const statusLabel = project.status === "shipped" ? "Shipped" : "In progress";
  const { prev, next } = getAdjacentProjects(
    project.slug,
    [...projects].sort(archiveOrder),
  );

  const star = demos.find((entry) => entry.slug === project.slug)?.color;
  const hasDemo = HOMEPAGE_SLUGS.some((slug) => slug === project.slug);
  const side = sideDemos.some((d) => d.slug === project.slug);
  const hasShowcasePlate = Boolean(project.image || project.diagram);
  const hasDiagramPlate = Boolean(project.image && project.diagram);

  return (
    <div
      className={"site-page winter-pages case-page " + projectTheme(project)}
    >
      <ProjectAtmosphereSync slug={project.slug} />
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
            <article>
              <header className="case-heading">
                <ProjectSky />
                <Valley index={1} />
                <div className="project-wrap">
                  <Link
                    href="/projects"
                    transitionTypes={["nav-back"]}
                    className="case-back"
                  >
                    <ArrowLeft size={16} aria-hidden="true" /> Project archive
                  </Link>
                  <div
                    className={
                      "case-lead" +
                      (hasDemo || side || hasShowcasePlate ? " has-stage" : "")
                    }
                  >
                    <div className="case-copy">
                      <div className="project-label">
                        <svg
                          width="20"
                          height="20"
                          viewBox="0 0 20 20"
                          aria-hidden="true"
                          style={{ color: star ?? "var(--tone)" }}
                        >
                          <path
                            d="M10 0Q11 9 20 10Q11 11 10 20Q9 11 0 10Q9 9 10 0"
                            fill="currentColor"
                          />
                        </svg>
                        {project.domain} <span> / </span> {project.year}{" "}
                        <span> / </span> {statusLabel}
                      </div>
                      <ViewTransition
                        name={"title-" + project.slug}
                        share="winter-title"
                        default="none"
                      >
                        <h1>{project.title}</h1>
                      </ViewTransition>
                      <p>{project.oneLiner}</p>
                      {project.liveUrl ||
                      project.repoUrl ||
                      project.bohrUrl ||
                      project.calendarUrl ? (
                        <div className="case-links">
                          {project.liveUrl ? (
                            <a
                              href={project.liveUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn-primary slot-trigger min-h-11 cursor-pointer"
                            >
                              <ExternalLink size={16} aria-hidden="true" />
                              <span>
                                <SlotRollText>Visit live site</SlotRollText>
                              </span>
                            </a>
                          ) : null}
                          {project.repoUrl ? (
                            <a
                              href={project.repoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn-secondary slot-trigger min-h-11 cursor-pointer"
                            >
                              <Github size={16} aria-hidden="true" />
                              <span>
                                <SlotRollText>GitHub repo</SlotRollText>
                              </span>
                            </a>
                          ) : null}
                          {project.bohrUrl ? (
                            <a
                              href={project.bohrUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn-secondary slot-trigger min-h-11 cursor-pointer"
                            >
                              <ExternalLink size={16} aria-hidden="true" />
                              <span>
                                <SlotRollText>Course page</SlotRollText>
                              </span>
                            </a>
                          ) : null}
                          {project.calendarUrl ? (
                            <a
                              href={project.calendarUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn-secondary slot-trigger min-h-11 cursor-pointer"
                            >
                              <ExternalLink size={16} aria-hidden="true" />
                              <span>
                                <SlotRollText>WLU calendar</SlotRollText>
                              </span>
                            </a>
                          ) : null}
                        </div>
                      ) : null}
                    </div>

                    {hasDemo ? (
                      <Experiment
                        slug={project.slug}
                        title={project.title}
                        image={project.image}
                      />
                    ) : side ? (
                      <Playground only={project.slug} />
                    ) : hasShowcasePlate ? (
                      <ProjectShowcaseStage project={project} />
                    ) : null}
                  </div>
                </div>
              </header>
              <div className="project-wrap case-body">
                <ProjectReadmePlate project={project}>
                  {side && project.image && (
                    <ProjectShowcaseStage belowFold project={project} />
                  )}
                  {hasDiagramPlate && (
                    <ProjectVisual project={project} mode="diagram" framed />
                  )}
                </ProjectReadmePlate>
                <nav aria-label="Adjacent projects" className="case-neighbors">
                  {[prev, next].map(
                    (neighbor, index) =>
                      neighbor && (
                        <Link
                          key={neighbor.slug}
                          href={`/projects/${neighbor.slug}`}
                          transitionTypes={[index ? "nav-forward" : "nav-back"]}
                          className={
                            projectTheme(neighbor) +
                            (index ? " next" : " previous")
                          }
                        >
                          <span className="project-label">
                            {index ? (
                              <>
                                Next project{" "}
                                <ArrowRight size={16} aria-hidden="true" />
                              </>
                            ) : (
                              <>
                                <ArrowLeft size={16} aria-hidden="true" />{" "}
                                Previous project
                              </>
                            )}
                          </span>
                          <span>{neighbor.title}</span>
                        </Link>
                      ),
                  )}
                </nav>
              </div>
            </article>
          </main>
        </ViewTransition>

        <Footer />
      </div>
    </div>
  );
}
