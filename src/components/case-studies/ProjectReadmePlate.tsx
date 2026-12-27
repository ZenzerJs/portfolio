import type { ReactNode } from "react";
import { Telescope, Snowflake } from "lucide-react";
import type { Project } from "@/content/projects";
import { TechIcon } from "@/components/ui/TechIcon";

export function ProjectReadmePlate({
  project,
  children,
}: {
  project: Project;
  children?: ReactNode;
}) {
  return (
    <div className="case-notes">
      <section className="project-facts" aria-label="At a glance">
        <div className="project-label">
          <Telescope size={18} aria-hidden="true" /> At a glance
        </div>
        <h2>{project.metric}</h2>
        <p>{project.architectureMoat}</p>
        <ul aria-label="Technologies used">
          {project.tags.map((tag) => (
            <li key={tag}>
              <TechIcon name={tag} size={15} />
              {tag}
            </li>
          ))}
        </ul>
      </section>
      <div className="case-sections">
        <section>
          <h2>Overview</h2>
          <p>{project.overview ?? project.oneLiner}</p>
        </section>
        {children}
        {[
          { title: "What I built", items: project.whatIBuilt },
          {
            title:
              project.category === "coursework" ? "Key topics" : "Highlights",
            items: project.highlights,
          },
        ].map(({ title, items }) => (
          <section key={title}>
            <h2>{title}</h2>
            <ul>
              {items.map((item) => (
                <li key={item}>
                  <Snowflake size={15} aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
