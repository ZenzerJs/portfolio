"use client";

import { Fragment, useState, type ReactNode } from "react";
import { LiveStatusRegion } from "@/components/ui/LiveStatusRegion";
import type { ProjectDomain } from "@/content/projects";

type Filter = "all" | ProjectDomain;

const filters: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "AI Systems", label: "AI Systems" },
  { value: "Full-Stack", label: "Full-Stack" },
  { value: "Spatial & ML", label: "Spatial & ML" },
  { value: "Coursework", label: "Coursework" },
];

export interface ProjectFilterItem {
  slug: string;
  domain: ProjectDomain;
  hasVisual: boolean;
  node: ReactNode;
}

interface ProjectsFilterProps {
  items: ProjectFilterItem[];
}

export function ProjectsFilter({ items }: ProjectsFilterProps) {
  const [filter, setFilter] = useState<Filter>("all");
  const [statusAnnouncement, setStatusAnnouncement] = useState<{
    message: string;
    key: number;
  }>({ message: "", key: 0 });

  const handleSelectFilter = (nextFilter: Filter) => {
    setFilter(nextFilter);
    const nextCount =
      nextFilter === "all"
        ? items.length
        : items.filter((item) => item.domain === nextFilter).length;
    const activeLabel =
      filters.find((entry) => entry.value === nextFilter)?.label ?? "All";

    const message =
      nextCount === 0
        ? nextFilter === "all"
          ? "No projects match the selected filter."
          : `No projects match the ${activeLabel} filter.`
        : nextFilter === "all"
          ? `Showing all ${nextCount} ${nextCount === 1 ? "project" : "projects"}.`
          : `Showing ${nextCount} ${nextCount === 1 ? "project" : "projects"} in ${activeLabel}.`;

    setStatusAnnouncement((prev) => ({
      message,
      key: prev.key + 1,
    }));
  };

  const filtered =
    filter === "all" ? items : items.filter((item) => item.domain === filter);
  const visualItems = filtered.filter((item) => item.hasVisual);
  const textOnlyItems = filtered.filter((item) => !item.hasVisual);
  const showDivider = visualItems.length > 0 && textOnlyItems.length > 0;

  return (
    <>
      <LiveStatusRegion
        message={statusAnnouncement.message}
        announcementKey={statusAnnouncement.key}
      />
      <div
        className="mb-8 flex flex-wrap gap-2"
        role="group"
        aria-label="Filter projects by domain"
      >
        {filters.map(({ value, label }) => {
          const isActive = filter === value;
          const count =
            value === "all"
              ? items.length
              : items.filter((item) => item.domain === value).length;

          return (
            <button
              key={value}
              type="button"
              aria-pressed={isActive}
              onClick={() => handleSelectFilter(value)}
              className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium backdrop-blur-sm transition-all duration-200 ${
                isActive
                  ? "border-accent/45 bg-accent/15 text-accent shadow-[inset_0_1px_0_rgba(94,234,212,0.22)]"
                  : "border-white/10 bg-white/[0.03] text-muted hover:border-white/20 hover:bg-white/[0.06] hover:text-foreground"
              }`}
            >
              <span>{label}</span>
              <span className="font-mono text-[13px] tabular-nums opacity-80">
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {filtered.length > 0 ? (
        <div className="space-y-12">
          {visualItems.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {visualItems.map((item) => (
                <Fragment key={item.slug}>{item.node}</Fragment>
              ))}
            </div>
          ) : null}

          {textOnlyItems.length > 0 ? (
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
                {textOnlyItems.map((item) => (
                  <Fragment key={item.slug}>{item.node}</Fragment>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="editorial-surface p-8 text-center">
          <p className="text-base text-muted">
            No projects match the selected filter.
          </p>
          <button
            type="button"
            onClick={() => handleSelectFilter("all")}
            className="btn-secondary mt-4"
          >
            Reset filter
          </button>
        </div>
      )}
    </>
  );
}
