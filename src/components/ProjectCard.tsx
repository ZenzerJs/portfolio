"use client";

import {
  useEffect,
  ViewTransition,
  type FocusEvent,
  type ReactNode,
} from "react";
import { projectTheme } from "./winter/projectTheme";
import Link from "next/link";
import { ArrowUpRight, ExternalLink, Github } from "lucide-react";
import type { ProjectCardSummary } from "@/content/projects";
import { useBorealAtmosphereActions } from "@/components/boreal/BorealAtmosphereContext";
import { PROJECT_AURORA_TINTS } from "@/components/boreal/types";
import { SlotRollText } from "@/components/ui/SlotRollText";

interface ProjectCardProps {
  project: ProjectCardSummary;
  featuredLead?: boolean;
  headingAs?: "h2" | "h3";
  visual?: ReactNode;
  demoAction?: string;
  techTags: ReactNode;
}

export function ProjectCard({
  project,
  featuredLead = false,
  headingAs = "h3",
  visual,
  demoAction,
  techTags,
}: ProjectCardProps) {
  const { setAuroraTint } = useBorealAtmosphereActions();
  const hasVisual = Boolean(visual);
  const Heading = headingAs;
  const projectTint = PROJECT_AURORA_TINTS[project.slug] ?? null;

  useEffect(() => {
    return () => {
      if (projectTint) {
        setAuroraTint(null, "card");
      }
    };
  }, [projectTint, setAuroraTint]);

  const handleActivateTint = () => {
    if (projectTint) {
      setAuroraTint(projectTint, "card");
    }
  };

  const handleResetTint = () => {
    if (projectTint) {
      setAuroraTint(null, "card");
    }
  };

  const handleBlur = (event: FocusEvent<HTMLElement>) => {
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) {
      return;
    }
    handleResetTint();
  };

  return (
    <article
      onMouseEnter={handleActivateTint}
      onFocus={handleActivateTint}
      onMouseLeave={handleResetTint}
      onBlur={handleBlur}
      className={`${projectTheme(project)} project-card focus-ring-container slot-trigger group relative flex flex-col overflow-hidden  ${
        featuredLead && hasVisual ? "lg:grid lg:grid-cols-[1.15fr_1fr]" : ""
      }`}
    >
      {/* Pure CSS top-edge teal/purple sheen revealed on hover */}
      <span
        aria-hidden="true"
        className="card-top-sheen pointer-events-none absolute inset-x-0 top-0 z-20 h-px"
      />

      <Link
        href={`/projects/${project.slug}`}
        transitionTypes={["nav-forward"]}
        className="focus-ring-target absolute inset-0 z-10 rounded-[inherit]"
        aria-label={`Read case study: ${project.title}`}
      />

      {hasVisual ? (
        <div
          className={`project-cover pointer-events-none ${
            featuredLead
              ? "border-b border-border lg:flex lg:items-stretch lg:border-b-0 lg:border-r lg:bg-[#070d1a]/55"
              : "border-b border-border"
          }`}
        >
          <ViewTransition
            name={`project-visual-${project.slug}`}
            share="morph"
            default="none"
          >
            {visual}
          </ViewTransition>
        </div>
      ) : null}

      <div className="card-copy flex flex-1 flex-col justify-between">
        <div>
          <div className="pointer-events-none relative z-20 flex items-center justify-between gap-2">
            <span className="font-mono text-[13px] font-medium tabular-nums text-accent">
              {demoAction ? (
                <Link
                  href={"/#demo-" + project.slug}
                  className="demo-shortcut"
                  aria-label={demoAction + " — " + project.title}
                >
                  <span aria-hidden="true">▶</span> {demoAction}
                </Link>
              ) : (
                project.metric
              )}
            </span>

            {project.repoUrl || project.liveUrl ? (
              <div className="flex shrink-0 items-center gap-0.5">
                {project.repoUrl ? (
                  <a
                    href={project.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${project.title} GitHub repository`}
                    className="pointer-events-auto relative z-20 inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-hover hover:text-foreground"
                  >
                    <Github size={17} aria-hidden="true" />
                  </a>
                ) : null}
                {project.liveUrl ? (
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${project.title} live demo`}
                    className="pointer-events-auto relative z-20 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg px-2.5 text-muted transition-colors hover:bg-surface-hover hover:text-foreground"
                  >
                    <span className="font-mono text-[13px]">Live</span>
                    <ExternalLink size={15} aria-hidden="true" />
                  </a>
                ) : null}
              </div>
            ) : null}
          </div>

          <div className="pointer-events-none mt-2">
            <ViewTransition
              name={"title-" + project.slug}
              share="winter-title"
              default="none"
            >
              <Heading
                className={`card-title font-semibold leading-snug tracking-[-0.015em] text-foreground transition-colors group-hover:text-accent ${
                  featuredLead ? "text-2xl sm:text-[1.65rem]" : "text-xl"
                }`}
              >
                {project.title}
              </Heading>
            </ViewTransition>

            <p className="mt-2.5 max-w-[58ch] text-[15px] leading-relaxed text-soft">
              {project.oneLiner}
            </p>
          </div>
        </div>

        <div className="card-baseline pointer-events-none mt-6 flex items-center justify-between gap-3 border-t border-border pt-4 font-mono text-[13px] text-muted">
          <ul
            aria-label="Technologies"
            className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1"
          >
            {techTags}
          </ul>
          <span className="inline-flex shrink-0 items-center gap-1.5 text-soft transition-colors group-hover:text-accent">
            <SlotRollText>Case study</SlotRollText>
            <ArrowUpRight
              size={15}
              aria-hidden="true"
              className="card-arrow-shift text-muted group-hover:text-accent"
            />
          </span>
        </div>
      </div>
    </article>
  );
}
