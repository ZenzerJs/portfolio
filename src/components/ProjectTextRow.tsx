"use client";

import { ViewTransition } from "react";
import type { ReactNode } from "react";
import { projectTheme } from "./winter/projectTheme";
import Link from "next/link";
import { ArrowUpRight, ExternalLink, Github } from "lucide-react";
import { SlotRollText } from "@/components/ui/SlotRollText";
import type { ProjectCardSummary } from "@/content/projects";

interface ProjectTextRowProps {
  project: ProjectCardSummary;
  techTags: ReactNode;
}

export function ProjectTextRow({ project, techTags }: ProjectTextRowProps) {
  return (
    <article
      className={`${projectTheme(project)} editorial-surface focus-ring-container slot-trigger group relative flex flex-col gap-4 overflow-hidden p-5  sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6 sm:py-5`}
    >
      <span
        aria-hidden="true"
        className="card-top-sheen pointer-events-none absolute inset-x-0 top-0 z-20 h-px group-hover:opacity-100 group-focus-within:opacity-100"
      />

      <Link
        href={`/projects/${project.slug}`}
        transitionTypes={["nav-forward"]}
        className="focus-ring-target absolute inset-0 z-10 rounded-[inherit]"
        aria-label={`Read case study: ${project.title}`}
      />

      <div className="pointer-events-none min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <ViewTransition
            name={"title-" + project.slug}
            share="winter-title"
            default="none"
          >
            <h2 className="text-lg font-semibold leading-snug tracking-[-0.015em] text-foreground transition-colors group-hover:text-accent">
              {project.title}
            </h2>
          </ViewTransition>
          <span className="font-mono text-[13px] font-medium tabular-nums text-accent">
            {project.metric}
          </span>
        </div>

        <p className="mt-1.5 max-w-[68ch] text-sm leading-relaxed text-soft">
          {project.oneLiner}
        </p>

        <ul
          aria-label="Technologies"
          className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[12px] text-muted"
        >
          {techTags}
        </ul>
      </div>

      <div className="relative z-20 flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end sm:justify-center">
        {project.repoUrl || project.liveUrl ? (
          <div className="flex items-center gap-0.5">
            {project.repoUrl ? (
              <a
                href={project.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${project.title} GitHub repository`}
                className="pointer-events-auto relative z-20 inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-muted transition-colors hover:bg-white/[0.08] hover:text-foreground"
              >
                <Github size={16} aria-hidden="true" />
              </a>
            ) : null}
            {project.liveUrl ? (
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${project.title} live demo`}
                className="pointer-events-auto relative z-20 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg px-2.5 text-muted transition-colors hover:bg-white/[0.08] hover:text-foreground"
              >
                <span className="font-mono text-[13px]">Live</span>
                <ExternalLink size={14} aria-hidden="true" />
              </a>
            ) : null}
          </div>
        ) : null}

        <span className="pointer-events-none inline-flex items-center gap-1.5 font-mono text-[13px] text-soft transition-colors group-hover:text-accent">
          <SlotRollText>Case study</SlotRollText>
          <ArrowUpRight
            size={15}
            aria-hidden="true"
            className="card-arrow-shift text-muted group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent motion-reduce:group-hover:translate-x-0 motion-reduce:group-hover:translate-y-0"
          />
        </span>
      </div>
    </article>
  );
}
