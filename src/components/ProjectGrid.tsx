import { ProjectVisual } from "@/components/ProjectVisual";
import { TechIcon } from "@/components/ui/TechIcon";
import type { ProjectCardSummary } from "@/content/projects";

export function renderProjectVisualSlot(
  project: ProjectCardSummary,
  { priority = false }: { priority?: boolean } = {},
) {
  if (!project.image && !project.diagram) {
    return undefined;
  }

  return (
    <ProjectVisual
      project={project}
      priority={priority}
      sizes="(max-width: 768px) 100vw, 460px"
    />
  );
}

export function renderProjectTechTags(
  tags: readonly string[],
  limit: number,
  { compact = false }: { compact?: boolean } = {},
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
      <TechIcon name={tag} size={13} />
      <span>{tag}</span>
    </li>
  ));
}
