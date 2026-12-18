import { ProjectCard } from "@/components/ProjectCard";
import { ProjectTextRow } from "@/components/ProjectTextRow";
import { ProjectVisual } from "@/components/ProjectVisual";
import { TechIcon } from "@/components/ui/TechIcon";
import type { ProjectCardSummary } from "@/content/projects";

interface ProjectGridProps {
  projects: ProjectCardSummary[];
  useSprite?: boolean;
}

export function renderProjectVisualSlot(
  project: ProjectCardSummary,
  {
    featuredLead = false,
    priority = false,
  }: { featuredLead?: boolean; priority?: boolean } = {},
) {
  if (!project.image && !project.diagram) {
    return undefined;
  }

  return (
    <ProjectVisual
      project={project}
      priority={priority}
      sizes={
        featuredLead
          ? "(max-width: 1024px) 100vw, 560px"
          : "(max-width: 768px) 100vw, 460px"
      }
    />
  );
}

export function renderProjectTechTags(
  tags: readonly string[],
  limit: number,
  { useSprite = false, compact = false }: { useSprite?: boolean; compact?: boolean } = {},
) {
  return tags.slice(0, limit).map((tag) => (
    <li
      key={tag}
      className={
        compact
          ? "inline-flex items-center gap-1.5"
          : "inline-flex items-center gap-1.5 text-[13px]"
      }
    >
      <TechIcon name={tag} size={13} useSprite={useSprite} />
      <span>{tag}</span>
    </li>
  ));
}

export function ProjectGrid({ projects, useSprite = false }: ProjectGridProps) {
  const visualProjects = projects.filter((p) => Boolean(p.image || p.diagram));
  const textOnlyProjects = projects.filter((p) => !p.image && !p.diagram);
  const showDivider = visualProjects.length > 0 && textOnlyProjects.length > 0;

  return (
    <div className="space-y-12">
      {visualProjects.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {visualProjects.map((project) => (
            <ProjectCard
              key={project.slug}
              project={project}
              headingAs="h2"
              visual={renderProjectVisualSlot(project)}
              techTags={renderProjectTechTags(project.tags, 3, { useSprite })}
            />
          ))}
        </div>
      ) : null}

      {textOnlyProjects.length > 0 ? (
        <div>
          {showDivider ? (
            <div className="mb-5 flex items-center gap-4">
              <span className="shrink-0 font-mono text-[13px] font-medium uppercase tracking-[0.08em] text-muted">
                Additional Projects &amp; Coursework
              </span>
              <span
                aria-hidden="true"
                className="h-px flex-1 bg-gradient-to-r from-border via-border/60 to-transparent"
              />
            </div>
          ) : null}

          <div className="space-y-3">
            {textOnlyProjects.map((project) => (
              <ProjectTextRow
                key={project.slug}
                project={project}
                techTags={renderProjectTechTags(project.tags, 4, {
                  useSprite,
                  compact: true,
                })}
              />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
