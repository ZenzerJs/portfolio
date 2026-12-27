"use client";

import { Search, SlidersHorizontal } from "lucide-react";
import { Fragment, useState, useLayoutEffect, type ReactNode } from "react";
import { LiveStatusRegion } from "@/components/ui/LiveStatusRegion";
import {
  ARCHIVE_RETURN_KEY,
  useDemoMemory,
  type ArchiveReturnState,
} from "@/components/winter/DemoSession";
import type { ProjectDomain } from "@/content/projects";

type Filter = "all" | ProjectDomain;

const filters: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "AI Systems", label: "AI Systems" },
  { value: "Full-Stack", label: "Full-Stack" },
  { value: "Spatial & ML", label: "Spatial & ML" },
  { value: "Research", label: "Research" },
  { value: "Developer Tools", label: "Developer Tools" },
  { value: "Coursework", label: "Coursework" },
];

export interface ProjectFilterItem {
  slug: string;
  domain: ProjectDomain;
  searchText?: string;
  hasVisual: boolean;
  node: ReactNode;
}

interface ProjectsFilterProps {
  items: ProjectFilterItem[];
}

export function ProjectsFilter({ items }: ProjectsFilterProps) {
  const memory = useDemoMemory();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [statusAnnouncement, setStatusAnnouncement] = useState<{
    message: string;
    key: number;
  }>({ message: "", key: 0 });

  // Restore query/filter and card focus on browser Back or Project archive return link.
  useLayoutEffect(() => {
    function restore() {
      const params = new URLSearchParams(location.search);
      setQuery(params.get("q") ?? "");
      setFilter(
        filters.find((f) => f.value === params.get("domain"))?.value ?? "all",
      );
    }
    restore();
    window.addEventListener("popstate", restore);

    const saved = memory?.get(ARCHIVE_RETURN_KEY) as
      | ArchiveReturnState
      | undefined;
    const returnCardPath =
      (history.state?.archiveCard as string | undefined) ??
      (saved?.focusOnReturn ? saved.cardPath : null);
    if (memory && saved?.focusOnReturn) {
      memory.set(ARCHIVE_RETURN_KEY, {
        ...saved,
        focusOnReturn: false,
      } satisfies ArchiveReturnState);
    }

    const frame = requestAnimationFrame(() => {
      if (!returnCardPath) return;
      const card = Array.from(
        document.querySelectorAll<HTMLAnchorElement>(
          "main a.focus-ring-target",
        ),
      ).find((a) => a.pathname === returnCardPath);
      card?.focus({ preventScroll: true });
      if (
        card &&
        (card.getBoundingClientRect().bottom < 60 ||
          card.getBoundingClientRect().top > innerHeight - 60)
      )
        card.scrollIntoView({ block: "center", behavior: "instant" });
    });
    function remember(event: MouseEvent) {
      const link =
        event.target instanceof Element &&
        event.target.closest<HTMLAnchorElement>("a.focus-ring-target");
      if (link && !event.metaKey && !event.ctrlKey) {
        history.replaceState(
          { ...history.state, archiveCard: link.pathname },
          "",
        );
        memory?.set(ARCHIVE_RETURN_KEY, {
          search: location.search,
          cardPath: link.pathname,
          focusOnReturn: false,
        } satisfies ArchiveReturnState);
      }
    }
    document.addEventListener("click", remember, true);
    return () => {
      window.removeEventListener("popstate", restore);
      cancelAnimationFrame(frame);
      document.removeEventListener("click", remember, true);
    };
  }, [memory]);

  function save(text: string, domain: Filter) {
    const url = new URL(location.href);
    if (text) url.searchParams.set("q", text);
    else url.searchParams.delete("q");
    if (domain !== "all") url.searchParams.set("domain", domain);
    else url.searchParams.delete("domain");
    history.replaceState(history.state, "", url);
    if (memory) {
      const prev = memory.get(ARCHIVE_RETURN_KEY) as
        | ArchiveReturnState
        | undefined;
      memory.set(ARCHIVE_RETURN_KEY, {
        search: url.search,
        cardPath: prev?.cardPath ?? null,
        focusOnReturn: false,
      } satisfies ArchiveReturnState);
    }
  }

  const matches = items.filter((item) =>
    query
      .toLowerCase()
      .trim()
      .split(/\s+/)
      .every((term) =>
        (item.searchText ?? item.slug).toLowerCase().includes(term),
      ),
  );
  const handleSelectFilter = (nextFilter: Filter, source = matches) => {
    setFilter(nextFilter);
    save(source === items ? "" : query, nextFilter);
    const nextCount =
      nextFilter === "all"
        ? source.length
        : source.filter((item) => item.domain === nextFilter).length;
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
    filter === "all"
      ? matches
      : matches.filter((item) => item.domain === filter);
  const visualItems = filtered.filter((item) => item.hasVisual);
  const textOnlyItems = filtered.filter((item) => !item.hasVisual);
  const showDivider = visualItems.length > 0 && textOnlyItems.length > 0;

  const counts = filters.map(({ value, label }) => ({
    value,
    label,
    count:
      value === "all"
        ? matches.length
        : matches.filter((item) => item.domain === value).length,
  }));
  return (
    <>
      <div className="archive-tools">
        <label className="search-field">
          <Search size={20} aria-hidden="true" />
          <input
            className="archive-search"
            type="search"
            aria-label="Search projects"
            placeholder="Search projects or tools"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (!e.target.value) handleSelectFilter(filter, items);
              else save(e.target.value, filter);
            }}
          />
        </label>
        <div className="archive-mobile">
          <label>
            <SlidersHorizontal size={16} aria-hidden="true" />
            <select
              aria-label="Filter projects by domain"
              value={filter}
              onChange={(event) =>
                handleSelectFilter(event.target.value as Filter)
              }
            >
              {counts.map(({ value, label, count }) => (
                <option key={value} value={value}>
                  {value === "all" ? "All domains" : label} ({count})
                </option>
              ))}
            </select>
          </label>
          <span>
            {filtered.length} {filtered.length === 1 ? "result" : "results"}
          </span>
        </div>
        <LiveStatusRegion
          message={
            query
              ? filtered.length + " matching projects"
              : statusAnnouncement.message
          }
          announcementKey={statusAnnouncement.key}
        />
        <div
          className="archive-domains"
          role="group"
          aria-label="Filter projects by domain"
        >
          {counts.map(({ value, label, count }) => {
            const isActive = filter === value;
            return (
              <button
                key={value}
                type="button"
                aria-pressed={isActive}
                onClick={() => handleSelectFilter(value)}
              >
                <span>{label}</span>
                <span className="font-mono text-[13px] tabular-nums opacity-80">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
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
                  <span className="font-mono text-[13px] font-medium uppercase tracking-[0.08em] text-muted">
                    More projects &amp; coursework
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
            onClick={() => {
              setQuery("");
              handleSelectFilter("all", items);
            }}
            className="btn-secondary mt-4"
          >
            Reset filter
          </button>
        </div>
      )}
    </>
  );
}
