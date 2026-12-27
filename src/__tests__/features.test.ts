import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_AURORA_TINT,
  PROJECT_AURORA_TINTS,
  getProjectAuroraTint,
} from "@/components/boreal/types";
import {
  FOCUSABLE_ELEMENT_SELECTOR,
  getFocusableElements,
} from "@/components/layout/CommandPalette";
import {
  filterCommandItems,
  resolveCommandPaletteKeyAction,
  type CommandSearchItem,
} from "@/components/layout/commandPaletteLogic";
import {
  applyInertToElements,
  collectOccludedLandmarks,
  resolveFocusTrapTarget,
  shouldRestoreMenuFocus,
  type InertableElement,
  type OccludableElement,
} from "@/components/layout/sidebarNavLogic";
import {
  getMappedTechIcons,
  getTechIconInfo,
  TECH_ICON_SPRITE_PATH,
} from "@/components/ui/TechIcon";
import { projects, toProjectCardSummary } from "@/content/projects";
import {
  commandPaletteProjects,
  toCommandPaletteProject,
} from "@/content/projectSearchIndex";
import {
  aboutContent,
  educationEntries,
  experiences,
  profile,
} from "@/data/portfolio";

describe("Aurora Project Tints (@/components/boreal/types)", () => {
  it("matches exact RGB color tuples for all defined project slugs", () => {
    expect(PROJECT_AURORA_TINTS["clinical-license-tracker"]).toEqual([52, 211, 153]);
    expect(PROJECT_AURORA_TINTS["resumeforge"]).toEqual([245, 158, 11]);
    expect(PROJECT_AURORA_TINTS["stock-analyst-agent"]).toEqual([56, 189, 248]);
    expect(PROJECT_AURORA_TINTS["wc26-travel-mapper"]).toEqual([45, 212, 191]);
    expect(PROJECT_AURORA_TINTS["arcane-hand-casting"]).toEqual([167, 139, 250]);
    expect(PROJECT_AURORA_TINTS["ripple"]).toEqual([96, 165, 250]);
    expect(PROJECT_AURORA_TINTS["ai-lab"]).toEqual([129, 140, 248]);
  });

  it("returns DEFAULT_AURORA_TINT [45, 212, 191] for unknown slugs", () => {
    expect(DEFAULT_AURORA_TINT).toEqual([45, 212, 191]);
    expect(getProjectAuroraTint("non-existent-project")).toEqual([45, 212, 191]);
  });

  it("returns a fresh array copy so mutating the return value does not mutate the constant", () => {
    const tint1 = getProjectAuroraTint("clinical-license-tracker");
    tint1[0] = 999;
    const tint2 = getProjectAuroraTint("clinical-license-tracker");
    expect(tint2[0]).toBe(52);
    expect(PROJECT_AURORA_TINTS["clinical-license-tracker"][0]).toBe(52);

    const defaultTint = getProjectAuroraTint("unknown-slug");
    defaultTint[0] = 999;
    expect(DEFAULT_AURORA_TINT[0]).toBe(45);
  });
});

describe("Command Palette Logic (@/components/layout/commandPaletteLogic)", () => {
  const sampleItems: CommandSearchItem[] = [
    {
      id: "resumeforge",
      group: "projects",
      label: "ResumeForge",
      subtitle: "Tailored typst resume engine",
      keywords: ["latex", "ai", "ats", "wasm"],
    },
    {
      id: "clinical",
      group: "projects",
      label: "Clinical License Tracker",
      subtitle: "Enterprise license tracking system",
      keywords: ["rbac", "audit", "hipaa", "ad"],
    },
    {
      id: "copy-email",
      group: "quick",
      label: "Copy Email",
      subtitle: "hello@example.com",
      keywords: ["contact", "inbox"],
    },
  ];

  it("returns all items when query is empty or whitespace", () => {
    expect(filterCommandItems(sampleItems, "")).toHaveLength(3);
    expect(filterCommandItems(sampleItems, "   ")).toHaveLength(3);
  });

  it("filters items case-insensitively across label, subtitle, group, and keywords", () => {
    // By label
    expect(filterCommandItems(sampleItems, "resumeforge")).toHaveLength(1);
    expect(filterCommandItems(sampleItems, "RESUME")).toHaveLength(1);

    // By subtitle
    expect(filterCommandItems(sampleItems, "engine")).toHaveLength(1);

    // By group
    expect(filterCommandItems(sampleItems, "projects")).toHaveLength(2);

    // By keywords
    expect(filterCommandItems(sampleItems, "wasm")).toHaveLength(1);
    expect(filterCommandItems(sampleItems, "HIPAA")).toHaveLength(1);
  });

  it("supports multi-token matching where every token must match across fields", () => {
    expect(filterCommandItems(sampleItems, "projects ats")).toHaveLength(1);
    expect(filterCommandItems(sampleItems, "projects rbac")).toHaveLength(1);
    expect(filterCommandItems(sampleItems, "projects nonexistent")).toHaveLength(0);
  });

  it("resolves key actions: Escape, Home, End, Enter, ArrowDown, ArrowUp, and boundary wrapping", () => {
    // Escape always closes
    expect(resolveCommandPaletteKeyAction("Escape", 0, 5)).toEqual({ type: "close" });

    // Empty list returns "none" for navigation & selection
    expect(resolveCommandPaletteKeyAction("ArrowDown", 0, 0)).toEqual({ type: "none" });
    expect(resolveCommandPaletteKeyAction("ArrowUp", 0, 0)).toEqual({ type: "none" });
    expect(resolveCommandPaletteKeyAction("Enter", 0, 0)).toEqual({ type: "none" });

    // ArrowDown standard increment and wrap-around
    expect(resolveCommandPaletteKeyAction("ArrowDown", 0, 3)).toEqual({ type: "move", nextIndex: 1 });
    expect(resolveCommandPaletteKeyAction("ArrowDown", 2, 3)).toEqual({ type: "move", nextIndex: 0 });

    // ArrowUp standard decrement and wrap-around
    expect(resolveCommandPaletteKeyAction("ArrowUp", 2, 3)).toEqual({ type: "move", nextIndex: 1 });
    expect(resolveCommandPaletteKeyAction("ArrowUp", 0, 3)).toEqual({ type: "move", nextIndex: 2 });

    // Home & End
    expect(resolveCommandPaletteKeyAction("Home", 2, 5)).toEqual({ type: "move", nextIndex: 0 });
    expect(resolveCommandPaletteKeyAction("End", 1, 5)).toEqual({ type: "move", nextIndex: 4 });

    // Enter selects clamped activeIndex
    expect(resolveCommandPaletteKeyAction("Enter", 2, 5)).toEqual({ type: "select", index: 2 });
    expect(resolveCommandPaletteKeyAction("Enter", -1, 5)).toEqual({ type: "select", index: 0 });
    expect(resolveCommandPaletteKeyAction("Enter", 10, 5)).toEqual({ type: "select", index: 4 });

    // Unrecognized key returns "none"
    expect(resolveCommandPaletteKeyAction("Tab", 0, 5)).toEqual({ type: "none" });

    // Home & End on empty list return "none"
    expect(resolveCommandPaletteKeyAction("Home", 0, 0)).toEqual({ type: "none" });
    expect(resolveCommandPaletteKeyAction("End", 0, 0)).toEqual({ type: "none" });

    // Out-of-range activeIndex for ArrowDown/ArrowUp wraps safely within [0, length - 1]
    const downFromNeg = resolveCommandPaletteKeyAction("ArrowDown", -1, 3);
    expect(downFromNeg.type).toBe("move");
    if (downFromNeg.type === "move") {
      expect(downFromNeg.nextIndex).toBeGreaterThanOrEqual(0);
      expect(downFromNeg.nextIndex).toBeLessThan(3);
    }
    const upFromHigh = resolveCommandPaletteKeyAction("ArrowUp", 10, 3);
    expect(upFromHigh.type).toBe("move");
    if (upFromHigh.type === "move") {
      expect(upFromHigh.nextIndex).toBeGreaterThanOrEqual(0);
      expect(upFromHigh.nextIndex).toBeLessThan(3);
    }
  });

  it("matches ambient motion pause commands by motion, pause, stop, and accessibility keywords", () => {
    const motionItems: CommandSearchItem[] = [
      {
        id: "toggle-motion",
        group: "atmosphere",
        label: "Pause Ambient Motion",
        subtitle: "Pause or resume aurora, snow, and smoke",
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
      },
    ];

    for (const query of ["motion", "pause", "stop", "accessibility", "atmosphere motion"]) {
      expect(filterCommandItems(motionItems, query)).toHaveLength(1);
    }
  });

  it("excludes tabindex=-1 listbox options from focusable modal elements while preserving active controls", () => {
    for (const part of FOCUSABLE_ELEMENT_SELECTOR.split(",").map((s) => s.trim())) {
      expect(part).toContain(':not([tabindex="-1"])');
    }

    const comboboxInput = {
      tagName: "INPUT",
      tabIndex: 0,
      getAttribute: (name: string) => (name === "role" ? "combobox" : null),
    } as unknown as HTMLElement;

    const clearButton = {
      tagName: "BUTTON",
      tabIndex: 0,
      getAttribute: (name: string) => (name === "aria-label" ? "Clear search" : null),
    } as unknown as HTMLElement;

    const optionButtonByAttr = {
      tagName: "BUTTON",
      tabIndex: 0,
      getAttribute: (name: string) =>
        name === "tabindex" ? "-1" : name === "role" ? "option" : null,
    } as unknown as HTMLElement;

    const optionButtonByProp = {
      tagName: "BUTTON",
      tabIndex: -1,
      getAttribute: (name: string) => (name === "role" ? "option" : null),
    } as unknown as HTMLElement;

    let receivedSelector = "";
    const mockDialog = {
      querySelectorAll: ((selector: string) => {
        receivedSelector = selector;
        return [
          comboboxInput,
          clearButton,
          optionButtonByAttr,
          optionButtonByProp,
        ];
      }) as unknown as HTMLElement["querySelectorAll"],
    };

    const focusables = getFocusableElements(mockDialog);
    expect(receivedSelector).toBe(FOCUSABLE_ELEMENT_SELECTOR);
    expect(focusables).toEqual([comboboxInput, clearButton]);
  });
});

describe("TechIcon Mapping & Contrast Guard (@/components/ui/TechIcon)", () => {
  it("returns matched: true with non-empty SVG path for supported technologies", () => {
    for (const name of ["TypeScript", "Python", "PostgreSQL", "Typst"]) {
      const info = getTechIconInfo(name);
      expect(info.matched).toBe(true);
      expect(info.path).toBeDefined();
      expect(typeof info.path).toBe("string");
      expect(info.path && info.path.length > 0).toBe(true);
    }
  });

  it("normalizes dark brand colors to contrast-safe #e2e8f0", () => {
    for (const darkBrand of ["Next.js", "Vercel", "GitHub"]) {
      const info = getTechIconInfo(darkBrand);
      expect(info.matched).toBe(true);
      expect(info.color.toLowerCase()).toBe("#e2e8f0");
    }
  });

  it("safely returns matched: false for unmatched conceptual strings", () => {
    for (const unmatched of ["Active Directory", "RBAC"]) {
      const info = getTechIconInfo(unmatched);
      expect(info.matched).toBe(false);
    }
  });

  it("keeps public/icons/tech-sprite.svg in sync with the generator and mapped icon slugs", async () => {
    const { buildTechSpriteSvg, TECH_SPRITE_ICONS } = await import(
      "../../scripts/generate-tech-sprite.mjs"
    );
    const spritePath = path.join(
      process.cwd(),
      "public",
      TECH_ICON_SPRITE_PATH.replace(/^\/+/, ""),
    );
    expect(fs.existsSync(spritePath), `Missing ${spritePath}`).toBe(true);

    const actualSvg = fs.readFileSync(spritePath, "utf8").replace(/\r\n/g, "\n");
    const expectedSvg = buildTechSpriteSvg() as string;
    expect(actualSvg).toBe(expectedSvg);

    const mappedIcons = getMappedTechIcons();
    const spriteIcons = TECH_SPRITE_ICONS as readonly {
      slug: string;
      hex: string;
    }[];
    expect(mappedIcons).toHaveLength(38);
    expect(spriteIcons).toHaveLength(mappedIcons.length);

    const spriteSymbolIds = Array.from(
      actualSvg.matchAll(/<symbol id="tech-icon-([^"]+)" viewBox="0 0 24 24">/g),
      (match) => match[1],
    );
    expect(spriteSymbolIds).toEqual(mappedIcons.map((icon) => icon.slug));

    const hexBySlug = new Map(spriteIcons.map((icon) => [icon.slug, icon.hex]));
    for (const icon of mappedIcons) {
      expect(hexBySlug.get(icon.slug)).toBe(icon.hex);
    }
  });
});

describe("Verified Projects & Portfolio Data Integrity", () => {
  it("verifies expected external liveUrl and repoUrl values for key projects", () => {
    const rf = projects.find((p) => p.slug === "resumeforge");
    expect(rf?.liveUrl).toBe("https://resumeforge.studio/");

    const arcane = projects.find((p) => p.slug === "arcane-hand-casting");
    expect(arcane?.liveUrl).toBe("https://arcane-hand-casting.vercel.app/");

    const ripple = projects.find((p) => p.slug === "ripple");
    expect(ripple?.liveUrl).toBe("https://zenzerjs.github.io/Ripple/");

    const aiLab = projects.find((p) => p.slug === "ai-lab");
    expect(aiLab?.liveUrl).toBe("https://zenzerjs.github.io/Ai-Lab/");

    const sia = projects.find((p) => p.slug === "bespoke-creative-showcase");
    expect(sia?.repoUrl).toBe("https://github.com/ZenzerJs/Sia-Portfolio");
  });

  it("removes geometry-dash-ai and includes ripple, ai-lab, stacktris", () => {
    const slugs = projects.map((p) => p.slug);
    expect(slugs).not.toContain("geometry-dash-ai");
    expect(slugs).toContain("ripple");
    expect(slugs).toContain("ai-lab");
    expect(slugs).toContain("stacktris");
  });

  it("includes ripple and ai-lab in PROJECT_AURORA_TINTS", () => {
    expect(PROJECT_AURORA_TINTS["ripple"]).toBeDefined();
    expect(PROJECT_AURORA_TINTS["ai-lab"]).toBeDefined();
    expect(PROJECT_AURORA_TINTS["ripple"]).toEqual([96, 165, 250]);
    expect(PROJECT_AURORA_TINTS["ai-lab"]).toEqual([129, 140, 248]);
  });

  it("guards privacy and accuracy: no Management Option and no Google interview leakage", () => {
    const combinedData = JSON.stringify({
      profile,
      aboutContent,
      experiences,
      educationEntries,
    });
    expect(combinedData).not.toContain("Management Option");
    expect(combinedData.toLowerCase()).not.toContain("google");
  });

  it("verifies every project has non-empty overview, highlights, and whatIBuilt, and zero projects carry legacy embed", () => {
    expect(projects.length).toBeGreaterThan(0);
    for (const project of projects) {
      expect(typeof project.overview, `Missing overview on ${project.slug}`).toBe("string");
      expect(project.overview?.trim().length, `Empty overview on ${project.slug}`).toBeGreaterThan(0);
      expect(Array.isArray(project.highlights)).toBe(true);
      expect(project.highlights.length, `Empty highlights on ${project.slug}`).toBeGreaterThan(0);
      expect(Array.isArray(project.whatIBuilt)).toBe(true);
      expect(project.whatIBuilt.length, `Empty whatIBuilt on ${project.slug}`).toBeGreaterThan(0);
      expect("embed" in (project as unknown as Record<string, unknown>)).toBe(false);
    }
  });

  it("verifies resumeforge uses real preview image /projects/interfaces/resumeforge-studio.png and liveUrl https://resumeforge.studio/", () => {
    const rf = projects.find((p) => p.slug === "resumeforge");
    expect(rf).toBeDefined();
    expect(rf?.image).toBe("/projects/interfaces/resumeforge-studio.png");
    expect(rf?.liveUrl).toBe("https://resumeforge.studio/");
  });

  it("enforces frame-src 'none' in next.config.ts CSP", () => {
    const nextConfigPath = path.resolve(process.cwd(), "next.config.ts");
    const nextConfigText = fs.readFileSync(nextConfigPath, "utf8");
    expect(nextConfigText).toContain("frame-src 'none'");
  });

  it("does not define Content-Security-Policy in vercel.json to prevent stale frame-src drift", () => {
    const vercelConfigPath = path.resolve(process.cwd(), "vercel.json");
    const vercelConfig = JSON.parse(fs.readFileSync(vercelConfigPath, "utf8")) as {
      headers?: Array<{ headers?: Array<{ key: string; value: string }> }>;
    };
    const allHeaderKeys = (vercelConfig.headers ?? []).flatMap((rule) =>
      (rule.headers ?? []).map((h) => h.key.toLowerCase()),
    );
    expect(allHeaderKeys).not.toContain("content-security-policy");
  });

  it("omits numeric grades (98%, 99%, final grade) from educationEntries and projects", () => {
    const combined = JSON.stringify({ educationEntries, projects });
    expect(combined).not.toContain("98%");
    expect(combined).not.toContain("99%");
    expect(combined.toLowerCase()).not.toContain("final grade");
  });

  it("defines an entry in PROJECT_AURORA_TINTS for every project slug", () => {
    for (const project of projects) {
      expect(
        PROJECT_AURORA_TINTS[project.slug],
        `Missing PROJECT_AURORA_TINTS entry for ${project.slug}`,
      ).toBeDefined();
    }
  });

  it("keeps sidebar availability pill synced with Summer 2027 and avoids double Live card labels", () => {
    expect(profile.shortAvailability).toContain("2027");
    expect(profile.shortAvailability).not.toContain("2026");

    const liveCount = projects.filter((project) => Boolean(project.liveUrl)).length;
    const liveProofPoint = profile.proofPoints.find((point) =>
      point.value.toLowerCase().includes("live"),
    );
    expect(liveProofPoint?.value).toBe(`${liveCount} Live`);

    for (const project of projects) {
      if (project.liveUrl) {
        expect(
          project.metric,
          `Project ${project.slug} metric repeats "Live" beside the card Live link`,
        ).not.toMatch(/\blive\b/i);
      }
    }
  });
});

describe("Slim DTO Projection & CommandPalette 5-Field Search Index", () => {
  const ALLOWED_CARD_KEYS = new Set([
    "slug",
    "title",
    "oneLiner",
    "domain",
    "metric",
    "architectureMoat",
    "tags",
    "repoUrl",
    "liveUrl",
    "image",
    "diagram",
  ]);
  const EXCLUDED_CARD_KEYS = [
    "overview",
    "highlights",
    "whatIBuilt",
    "stackSummary",
    "bohrUrl",
    "calendarUrl",
  ] as const;

  it("projects only allowed card fields and strips case-study narrative and course URL fields", () => {
    for (const project of projects) {
      const summary = toProjectCardSummary(project);
      const keys = Object.keys(summary);

      for (const key of keys) {
        expect(
          ALLOWED_CARD_KEYS.has(key),
          `Unexpected key "${key}" in ProjectCardSummary for ${project.slug}`,
        ).toBe(true);
      }

      for (const excluded of EXCLUDED_CARD_KEYS) {
        expect(
          excluded in summary,
          `Excluded key "${excluded}" leaked into ProjectCardSummary for ${project.slug}`,
        ).toBe(false);
      }

      expect(summary.slug).toBe(project.slug);
      expect(summary.title).toBe(project.title);
      expect(summary.oneLiner).toBe(project.oneLiner);
      expect(summary.domain).toBe(project.domain);
      expect(summary.metric).toBe(project.metric);
      expect(summary.architectureMoat).toBe(project.architectureMoat);
      expect(summary.tags).toEqual(project.tags);
    }
  });

  it("keeps standalone 5-field commandPaletteProjects strictly synced with projects without importing courses.ts", () => {
    expect(commandPaletteProjects).toHaveLength(projects.length);

    for (let i = 0; i < projects.length; i += 1) {
      const entry = commandPaletteProjects[i];
      const expected = toCommandPaletteProject(projects[i]);

      expect(Object.keys(entry).sort()).toEqual([
        "domain",
        "metric",
        "slug",
        "tags",
        "title",
      ]);
      expect(entry).toEqual(expected);
    }

    const searchIndexPath = path.resolve(
      process.cwd(),
      "src/content/projectSearchIndex.ts",
    );
    const source = fs.readFileSync(searchIndexPath, "utf8");
    expect(source).not.toContain("data/courses");
    expect(source).not.toContain("laurierCourses");
    expect(source).not.toContain("whatIBuilt");
    expect(source).not.toContain("overview");
  });
});

describe("SidebarNav Mobile Drawer Logic (@/components/layout/sidebarNavLogic)", () => {
  it("cycles focus within the drawer including the leading close button on Tab and Shift+Tab", () => {
    const focusables = ["close-btn", "nav-top", "nav-work", "resume-link"];

    // Empty container returns null
    expect(resolveFocusTrapTarget([], null, false)).toBeNull();

    // Outside focus pulls into first (Tab) or last (Shift+Tab)
    expect(resolveFocusTrapTarget(focusables, null, false)).toBe("close-btn");
    expect(resolveFocusTrapTarget(focusables, null, true)).toBe("resume-link");
    expect(resolveFocusTrapTarget(focusables, "outside-el", false)).toBe("close-btn");
    expect(resolveFocusTrapTarget(focusables, "outside-el", true)).toBe("resume-link");

    // Boundary wrapping
    expect(resolveFocusTrapTarget(focusables, "close-btn", true)).toBe("resume-link");
    expect(resolveFocusTrapTarget(focusables, "resume-link", false)).toBe("close-btn");

    // Middle items allow default browser traversal
    expect(resolveFocusTrapTarget(focusables, "close-btn", false)).toBeNull();
    expect(resolveFocusTrapTarget(focusables, "nav-top", false)).toBeNull();
    expect(resolveFocusTrapTarget(focusables, "nav-work", true)).toBeNull();
    expect(resolveFocusTrapTarget(focusables, "resume-link", true)).toBeNull();
  });

  it("marks occluded landmarks inert and idempotently restores their prior inert state", () => {
    const siteShell: InertableElement = { inert: false };
    const skipLink: InertableElement = { inert: false };
    const alreadyInert: InertableElement = { inert: true };

    const restore = applyInertToElements([
      siteShell,
      skipLink,
      siteShell, // duplicate should not overwrite saved prior state
      alreadyInert,
    ]);

    expect(siteShell.inert).toBe(true);
    expect(skipLink.inert).toBe(true);
    expect(alreadyInert.inert).toBe(true);

    restore();
    expect(siteShell.inert).toBe(false);
    expect(skipLink.inert).toBe(false);
    expect(alreadyInert.inert).toBe(true);

    // Subsequent restore calls are no-ops and do not clobber later mutations
    siteShell.inert = true;
    restore();
    expect(siteShell.inert).toBe(true);
  });

  it("collects mobile header with queried landmarks while ignoring null refs and dialog ancestors", () => {
    const dialog: OccludableElement = { inert: false };
    const siteShell: OccludableElement = {
      inert: false,
      contains: () => false,
    };
    const skipLink: OccludableElement = {
      inert: false,
      contains: () => false,
    };
    const mobileHeader: OccludableElement = {
      inert: false,
      contains: () => false,
    };
    const dialogWrapper: OccludableElement = {
      inert: false,
      contains: (node) => node === dialog,
    };

    const occluded = collectOccludedLandmarks(
      [siteShell, skipLink, dialogWrapper, dialog],
      [mobileHeader, null, undefined, siteShell],
      dialog,
    );

    expect(occluded).toEqual([siteShell, skipLink, mobileHeader]);

    const restore = applyInertToElements(occluded);
    expect(siteShell.inert).toBe(true);
    expect(skipLink.inert).toBe(true);
    expect(mobileHeader.inert).toBe(true);
    expect(dialogWrapper.inert).toBe(false);
    expect(dialog.inert).toBe(false);

    restore();
    expect(siteShell.inert).toBe(false);
    expect(skipLink.inert).toBe(false);
    expect(mobileHeader.inert).toBe(false);
  });

  it("preserves a mobile header's pre-existing inert state when restoring occluded landmarks", () => {
    const mobileHeader: OccludableElement = {
      inert: true,
      contains: () => false,
    };
    const siteShell: OccludableElement = {
      inert: false,
      contains: () => false,
    };

    const occluded = collectOccludedLandmarks(
      [siteShell],
      [mobileHeader],
      null,
    );
    expect(occluded).toEqual([siteShell, mobileHeader]);

    const restore = applyInertToElements(occluded);
    expect(siteShell.inert).toBe(true);
    expect(mobileHeader.inert).toBe(true);

    restore();
    expect(siteShell.inert).toBe(false);
    expect(mobileHeader.inert).toBe(true);
  });

  it("restores focus to the mobile menu button only when requested on mobile viewports", () => {
    expect(shouldRestoreMenuFocus(true, false)).toBe(true);
    expect(shouldRestoreMenuFocus(true, true)).toBe(false);
    expect(shouldRestoreMenuFocus(false, false)).toBe(false);
    expect(shouldRestoreMenuFocus(false, true)).toBe(false);
  });
});
