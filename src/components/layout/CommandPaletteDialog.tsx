"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Check,
  Code2,
  FileText,
  Flame,
  Github,
  Hash,
  Linkedin,
  Mail,
  Pause,
  Play,
  Search,
  Snowflake,
  Sparkles,
  X,
} from "lucide-react";
import { useBorealAtmosphere } from "@/components/boreal/BorealAtmosphereContext";
import {
  AURORA_PRESET_STRENGTH,
  type AuroraIntensity,
} from "@/components/boreal/types";
import { applyInertToElements } from "@/components/layout/sidebarNavLogic";
import { LiveStatusRegion } from "@/components/ui/LiveStatusRegion";
import { commandPaletteProjects } from "@/content/projectSearchIndex";
import { links, navSections, profile } from "@/data/portfolio";
import { copyTextToClipboard } from "@/lib/clipboard";
import { acquireScrollLock } from "@/lib/scrollLock";
import { navigateToSection } from "@/lib/sectionNavigation";
import {
  PALETTE_WILL_TAKE_FOCUS,
  filterCommandItems,
  getFocusableElements,
  resolveCommandPaletteKeyAction,
  type CommandGroupId,
  type CommandSearchItem,
} from "./commandPaletteLogic";

interface CommandPaletteItem extends CommandSearchItem {
  action: () => void;
  keepsOpen?: boolean;
  badge?: string;
  badgeTone?: "accent" | "error";
  icon: React.ReactNode;
}

type CopyStatus = "idle" | "copied" | "error";

const GROUPS: Array<{ id: CommandGroupId; label: string }> = [
  { id: "quick", label: "Quick Actions" },
  { id: "projects", label: "Projects" },
  { id: "sections", label: "Sections" },
  { id: "atmosphere", label: "Atmosphere" },
];

const AURORA_CYCLE: AuroraIntensity[] = ["quiet", "balanced", "vivid"];

const AURORA_LABELS = {
  quiet: "Quiet",
  balanced: "Balanced",
  vivid: "Vivid",
} as const;

export function CommandPaletteDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const pathname = usePathname();
  const listboxId = useId();
  const inputId = useId();

  const {
    aurora,
    auroraStrength,
    cycleAurora,
    snow,
    toggleSnow,
    stoked,
    toggleStoked,
    motionPaused,
    osReducedMotion,
    toggleMotionPaused,
  } = useBorealAtmosphere();

  const [query, setQuery] = useState("");
  const [hasQueryChanged, setHasQueryChanged] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [copyStatus, setCopyStatus] = useState<CopyStatus>("idle");
  const [actionAnnouncement, setActionAnnouncement] = useState<{
    message: string;
    key: number;
  }>({ message: "", key: 0 });

  const overlayRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const restoreInertRef = useRef<(() => void) | null>(null);
  const releaseScrollLockRef = useRef<(() => void) | null>(null);
  const skipFocusRestoreRef = useRef(false);

  const releaseOverlayLocks = useCallback(() => {
    restoreInertRef.current?.();
    restoreInertRef.current = null;
    releaseScrollLockRef.current?.();
    releaseScrollLockRef.current = null;
  }, []);

  const announceAction = useCallback((message: string) => {
    setActionAnnouncement((prev) => ({
      message,
      key: prev.key + 1,
    }));
  }, []);

  const handleCopyEmail = useCallback(async () => {
    const ok = await copyTextToClipboard(profile.email);
    setCopyStatus(ok ? "copied" : "error");
    announceAction(ok ? "Email copied to clipboard" : "Could not copy email");
  }, [announceAction]);

  const handleCycleAurora = useCallback(() => {
    const idx = AURORA_CYCLE.indexOf(aurora);
    const nextPreset = AURORA_CYCLE[(idx + 1) % AURORA_CYCLE.length];
    const nextStrength = AURORA_PRESET_STRENGTH[nextPreset];
    cycleAurora();
    announceAction(
      `Aurora intensity set to ${AURORA_LABELS[nextPreset]}, ${nextStrength}%`,
    );
  }, [aurora, cycleAurora, announceAction]);

  const handleToggleSnow = useCallback(() => {
    const nextSnow = snow === "flurry" ? "still" : "flurry";
    toggleSnow();
    announceAction(
      nextSnow === "flurry" ? "Snowfall turned on" : "Snowfall turned off",
    );
  }, [snow, toggleSnow, announceAction]);

  const handleToggleStoked = useCallback(() => {
    const nextStoked = !stoked;
    toggleStoked();
    announceAction(nextStoked ? "Cabin hearth stoked" : "Cabin hearth calmed");
  }, [stoked, toggleStoked, announceAction]);

  const handleToggleMotionPaused = useCallback(() => {
    if (osReducedMotion) {
      announceAction(
        "Ambient motion stays paused by system reduced-motion setting",
      );
      return;
    }
    const nextPaused = !motionPaused;
    toggleMotionPaused();
    announceAction(
      nextPaused ? "Ambient motion paused" : "Ambient motion resumed",
    );
  }, [motionPaused, osReducedMotion, toggleMotionPaused, announceAction]);

  useEffect(() => {
    if (copyStatus !== "copied") return;
    const timer = window.setTimeout(() => {
      onClose();
    }, 650);
    return () => window.clearTimeout(timer);
  }, [copyStatus, onClose]);

  useEffect(() => {
    // Dismiss a mobile drawer before recording return focus or taking its lock.
    window.dispatchEvent(new Event(PALETTE_WILL_TAKE_FOCUS));
    const prevFocus = document.activeElement as HTMLElement | null;
    const overlay = overlayRef.current;

    if (overlay) {
      const occludedElements = Array.from(document.body.children).filter(
        (child): child is HTMLElement =>
          child instanceof HTMLElement &&
          child !== overlay &&
          !child.contains(overlay),
      );
      restoreInertRef.current = applyInertToElements(occludedElements);
    }

    releaseScrollLockRef.current = acquireScrollLock();

    const rafId = requestAnimationFrame(() => {
      inputRef.current?.focus();
    });

    return () => {
      cancelAnimationFrame(rafId);
      releaseOverlayLocks();
      if (!skipFocusRestoreRef.current && prevFocus && prevFocus.isConnected) {
        prevFocus.focus();
      }
    };
  }, [releaseOverlayLocks]);

  const filteredItems = useMemo(() => {
    const quickItems: CommandPaletteItem[] = [
      {
        id: "copy-email",
        group: "quick",
        label: "Copy Email",
        subtitle: profile.email,
        keywords: ["email", "contact", "copy", profile.email],
        badge:
          copyStatus === "copied"
            ? "Copied"
            : copyStatus === "error"
              ? "Failed"
              : undefined,
        badgeTone: copyStatus === "error" ? "error" : "accent",
        icon:
          copyStatus === "copied" ? (
            <Check size={16} className="text-accent" aria-hidden="true" />
          ) : copyStatus === "error" ? (
            <AlertCircle
              size={16}
              className="text-rose-400"
              aria-hidden="true"
            />
          ) : (
            <Mail size={16} aria-hidden="true" />
          ),
        action: handleCopyEmail,
        keepsOpen: true,
      },
      {
        id: "open-resume",
        group: "quick",
        label: "Open Resume PDF",
        subtitle: "View curriculum vitae",
        keywords: ["resume", "cv", "pdf", "bio"],
        icon: <FileText size={16} aria-hidden="true" />,
        action: () => {
          window.open(links.resume, "_blank", "noopener,noreferrer");
          onClose();
        },
      },
      {
        id: "open-github",
        group: "quick",
        label: "Open GitHub",
        subtitle: "github.com",
        keywords: ["github", "code", "repo", "git"],
        icon: <Github size={16} aria-hidden="true" />,
        action: () => {
          window.open(links.github, "_blank", "noopener,noreferrer");
          onClose();
        },
      },
      {
        id: "open-linkedin",
        group: "quick",
        label: "Open LinkedIn",
        subtitle: "linkedin.com",
        keywords: ["linkedin", "social", "connect", "network"],
        icon: <Linkedin size={16} aria-hidden="true" />,
        action: () => {
          window.open(links.linkedin, "_blank", "noopener,noreferrer");
          onClose();
        },
      },
    ];

    const projectItems: CommandPaletteItem[] = commandPaletteProjects.map(
      (project) => ({
        id: `project-${project.slug}`,
        group: "projects",
        label: project.title,
        subtitle: `${project.metric} · ${project.domain}`,
        keywords: [project.domain, ...(project.tags ?? []), project.slug],
        icon: <Code2 size={16} aria-hidden="true" />,
        action: () => {
          onClose();
          router.push(`/projects/${project.slug}`);
        },
      }),
    );

    const sectionItems: CommandPaletteItem[] = navSections.map((section) => ({
      id: `section-${section.id}`,
      group: "sections",
      label: section.label,
      subtitle: `/#${section.id}`,
      keywords: [section.id, section.label, "scroll", "jump"],
      icon: <Hash size={16} aria-hidden="true" />,
      action: () => {
        if (pathname === "/") {
          skipFocusRestoreRef.current = true;
          releaseOverlayLocks();
          onClose();
          navigateToSection(section.id);
        } else {
          onClose();
          router.push(`/#${section.id}`);
        }
      },
    }));

    const atmosphereItems: CommandPaletteItem[] = [
      {
        id: "cycle-aurora",
        group: "atmosphere",
        label: "Cycle Aurora Intensity",
        subtitle: "Toggle quiet, balanced, or vivid glow",
        keywords: ["aurora", "intensity", "theme", "glow", "atmosphere"],
        icon: <Sparkles size={16} aria-hidden="true" />,
        badge: `${AURORA_LABELS[aurora]} · ${auroraStrength}%`,
        action: handleCycleAurora,
        keepsOpen: true,
      },
      {
        id: "toggle-snow",
        group: "atmosphere",
        label: "Toggle Snowfall",
        subtitle: "Particle snowfall effect",
        keywords: ["snow", "snowfall", "winter", "particles", "atmosphere"],
        icon: <Snowflake size={16} aria-hidden="true" />,
        badge: snow === "flurry" ? "On" : "Off",
        action: handleToggleSnow,
        keepsOpen: true,
      },
      {
        id: "stoke-hearth",
        group: "atmosphere",
        label: "Stoke Cabin Hearth",
        subtitle: "Warm ambient hearth accent",
        keywords: ["hearth", "fire", "stoke", "cabin", "warmth", "atmosphere"],
        icon: <Flame size={16} aria-hidden="true" />,
        badge: stoked ? "Stoked" : "Calm",
        action: handleToggleStoked,
        keepsOpen: true,
      },
      {
        id: "toggle-motion",
        group: "atmosphere",
        label: motionPaused ? "Resume Ambient Motion" : "Pause Ambient Motion",
        subtitle: osReducedMotion
          ? "Paused by system reduced-motion setting"
          : "Pause or resume aurora, snow, and smoke",
        keywords: [
          "motion",
          "pause",
          "resume",
          "play",
          "stop",
          "animation",
          "animations",
          "reduced",
          "accessibility",
          "a11y",
          "atmosphere",
        ],
        icon: motionPaused ? (
          <Pause size={16} aria-hidden="true" />
        ) : (
          <Play size={16} aria-hidden="true" />
        ),
        badge: osReducedMotion
          ? "Paused (OS)"
          : motionPaused
            ? "Paused"
            : "Playing",
        action: handleToggleMotionPaused,
        keepsOpen: true,
      },
    ];

    const allItems: CommandPaletteItem[] = [
      ...quickItems,
      ...projectItems,
      ...sectionItems,
      ...atmosphereItems,
    ];

    return filterCommandItems(allItems, query);
  }, [
    aurora,
    auroraStrength,
    copyStatus,
    handleCopyEmail,
    handleCycleAurora,
    handleToggleMotionPaused,
    handleToggleSnow,
    handleToggleStoked,
    motionPaused,
    osReducedMotion,
    onClose,
    pathname,
    query,
    releaseOverlayLocks,
    router,
    snow,
    stoked,
  ]);

  const searchMessage = useMemo(() => {
    if (!hasQueryChanged) return "";
    if (filteredItems.length === 0) {
      return "No matching commands found.";
    }
    const trimmed = query.trim();
    const countLabel = `${filteredItems.length} ${
      filteredItems.length === 1 ? "matching command" : "matching commands"
    }`;
    return trimmed
      ? `${countLabel} for "${trimmed}".`
      : `Showing all ${filteredItems.length} commands.`;
  }, [hasQueryChanged, filteredItems.length, query]);

  const clampedActiveIndex =
    filteredItems.length === 0
      ? -1
      : Math.max(0, Math.min(activeIndex, filteredItems.length - 1));
  const activeItem =
    clampedActiveIndex >= 0 ? filteredItems[clampedActiveIndex] : undefined;
  const activeOptionId = activeItem ? `cmd-option-${activeItem.id}` : undefined;

  useEffect(() => {
    if (!activeOptionId) return;
    document.getElementById(activeOptionId)?.scrollIntoView({ block: "nearest" });
  }, [activeOptionId]);

  const executeItem = (item: CommandPaletteItem) => {
    item.action();
    if (item.keepsOpen) {
      inputRef.current?.focus();
    }
  };

  const handleInputKeyDown = (e: React.KeyboardEvent) => {
    const action = resolveCommandPaletteKeyAction(
      e.key,
      clampedActiveIndex,
      filteredItems.length,
    );

    if (action.type === "close") {
      e.preventDefault();
      onClose();
    } else if (action.type === "move") {
      e.preventDefault();
      setActiveIndex(action.nextIndex);
    } else if (action.type === "select") {
      e.preventDefault();
      const selected = filteredItems[action.index];
      if (selected) {
        executeItem(selected);
      }
    }
  };

  // Mobile keyboards can shrink the visual viewport without resizing the page.
  useEffect(() => {
    const viewport = window.visualViewport;
    const overlay = overlayRef.current;
    if (!viewport || !overlay) return;
    const fit = () => {
      overlay.style.height = viewport.height + "px";
      overlay.style.top = viewport.offsetTop + "px";
    };
    fit();
    viewport.addEventListener("resize", fit);
    viewport.addEventListener("scroll", fit);
    return () => {
      viewport.removeEventListener("resize", fit);
      viewport.removeEventListener("scroll", fit);
    };
  }, []);

  const handleDialogKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
      return;
    }

    if (e.key !== "Tab") return;

    const dialog = dialogRef.current;
    if (!dialog) return;
    const focusables = getFocusableElements(dialog);
    if (focusables.length === 0) return;

    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement as HTMLElement | null;

    if (!active || !dialog.contains(active)) {
      e.preventDefault();
      (e.shiftKey ? last : first).focus();
      return;
    }

    if (e.shiftKey && active === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return (
    <div
      ref={overlayRef}
      className="palette-overlay fixed inset-0 z-[70] flex items-start justify-center bg-[#050a14]/84 px-4 pt-[min(14vh,7rem)]"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Quick switcher"
        onKeyDown={handleDialogKeyDown}
        className="glass-panel animate-modal-enter w-full max-w-xl overflow-hidden rounded-xl border-border-hover/50"
      >
        <LiveStatusRegion
          message={actionAnnouncement.message}
          announcementKey={actionAnnouncement.key}
        />
        <LiveStatusRegion message={searchMessage} debounceMs={250} />
        <div className="flex min-h-12 items-center border-b border-border/80 px-4">
          <Search
            size={18}
            className="shrink-0 text-muted"
            aria-hidden="true"
          />
          <label htmlFor={inputId} className="sr-only">
            Search commands, projects, and sections
          </label>
          <input
            ref={inputRef}
            id={inputId}
            role="combobox"
            aria-expanded="true"
            aria-controls={listboxId}
            aria-activedescendant={activeOptionId}
            aria-autocomplete="list"
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setHasQueryChanged(true);
              setActiveIndex(0);
            }}
            onKeyDown={handleInputKeyDown}
            placeholder="Search projects & more"
            className="command-palette-input min-h-12 w-full bg-transparent px-3 text-sm text-foreground placeholder:text-muted"
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setHasQueryChanged(true);
                setActiveIndex(0);
                inputRef.current?.focus();
              }}
              className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center text-[13px] text-muted transition-colors hover:text-foreground"
              aria-label="Clear search"
            >
              <X size={16} aria-hidden="true" />
            </button>
          ) : (
            <kbd className="hidden rounded border border-border bg-white/[0.04] px-1.5 py-0.5 font-mono text-[13px] text-muted sm:inline-flex">
              ESC
            </kbd>
          )}
          <button type="button" className="palette-close" onClick={onClose}>
            Close
          </button>
        </div>

        <div
          id={listboxId}
          role="listbox"
          aria-label="Commands"
          data-lenis-prevent
          className="max-h-[min(60vh,420px)] overflow-y-auto p-2"
        >
          {filteredItems.length === 0 ? (
            <div className="flex min-h-16 items-center justify-center px-4 py-8 text-center text-sm text-muted">
              No matching commands found.
            </div>
          ) : (
            GROUPS.map((group) => {
              const groupItems = filteredItems
                .map((item, flatIndex) => ({ item, flatIndex }))
                .filter(({ item }) => item.group === group.id);

              if (groupItems.length === 0) return null;

              const groupLabelId = `${listboxId}-group-${group.id}`;

              return (
                <div
                  key={group.id}
                  role="group"
                  aria-labelledby={groupLabelId}
                  className="mb-2 last:mb-0"
                >
                  <div
                    id={groupLabelId}
                    className="px-3 pb-1 pt-2 font-mono text-[13px] font-medium uppercase tracking-wider text-muted"
                  >
                    {group.label}
                  </div>
                  <div className="flex flex-col gap-1">
                    {groupItems.map(({ item, flatIndex }) => {
                      const isActive = flatIndex === clampedActiveIndex;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="option"
                          tabIndex={-1}
                          id={`cmd-option-${item.id}`}
                          aria-selected={isActive}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => executeItem(item)}
                          onMouseEnter={() => setActiveIndex(flatIndex)}
                          className={`group flex min-h-11 w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                            isActive
                              ? "bg-white/[0.08] font-medium text-foreground"
                              : "text-soft hover:bg-white/[0.04] hover:text-foreground"
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <span
                              className={`shrink-0 transition-colors ${
                                isActive ? "text-accent" : "text-muted"
                              }`}
                              aria-hidden="true"
                            >
                              {item.icon}
                            </span>
                            <div className="flex min-w-0 flex-col">
                              <span className="truncate text-sm font-medium text-foreground">
                                {item.label}
                              </span>
                              {item.subtitle ? (
                                <span className="truncate font-mono text-[13px] text-muted">
                                  {item.subtitle}
                                </span>
                              ) : null}
                            </div>
                          </div>
                          {item.badge ? (
                            <span
                              className={`ml-2 shrink-0 rounded border px-2 py-0.5 font-mono text-[13px] tabular-nums ${
                                item.badgeTone === "error"
                                  ? "border-rose-400/35 bg-rose-500/10 text-rose-300"
                                  : "border-border bg-white/[0.05] text-accent"
                              }`}
                            >
                              {item.badge}
                            </span>
                          ) : (
                            <ArrowRight
                              size={14}
                              className={`ml-2 shrink-0 transition-opacity ${
                                isActive
                                  ? "text-accent opacity-100"
                                  : "opacity-0"
                              }`}
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="palette-hints flex min-h-11 items-center justify-between border-t border-border/80 px-4 py-2 font-mono text-[13px] text-muted">
          <div className="flex items-center gap-2">
            <span>↑↓ Navigate</span>
            <span>·</span>
            <span>↵ Select</span>
            <span>·</span>
            <span>ESC Close</span>
          </div>
          <span className="hidden text-[13px] sm:inline">Portfolio search</span>
        </div>
      </div>
    </div>
  );
}
