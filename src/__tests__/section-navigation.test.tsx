// @vitest-environment happy-dom
import fs from "node:fs";
import path from "node:path";
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BorealAtmosphereProvider } from "@/components/boreal/BorealAtmosphereContext";
import { Hero } from "@/components/hero/Hero";
import { HeroWorkBridgeButton } from "@/components/hero/HeroWorkBridgeButton";
import { CommandPalette } from "@/components/layout/CommandPalette";
import { CommandPaletteDialog } from "@/components/layout/CommandPaletteDialog";
import { SidebarNav } from "@/components/layout/SidebarNav";
import {
  acquireScrollLock,
  isScrollLocked,
} from "@/lib/scrollLock";
import {
  getSectionScrollOffset,
  navigateToSection,
  normalizeSectionId,
} from "@/lib/sectionNavigation";

const {
  scrollToTargetMock,
  pauseSmoothScrollMock,
  resumeSmoothScrollMock,
  routerPushMock,
} = vi.hoisted(() => ({
  scrollToTargetMock: vi.fn(),
  pauseSmoothScrollMock: vi.fn(),
  resumeSmoothScrollMock: vi.fn(),
  routerPushMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ push: routerPushMock }),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    transitionTypes: _transitionTypes,
    ...rest
  }: {
    href: string;
    children?: ReactNode;
    transitionTypes?: string[];
    [key: string]: unknown;
  }) => {
    void _transitionTypes;
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  },
}));

vi.mock("@/components/boreal/SmoothScrollProvider", () => ({
  scrollToTarget: scrollToTargetMock,
  pauseSmoothScroll: pauseSmoothScrollMock,
  resumeSmoothScroll: resumeSmoothScrollMock,
}));

vi.mock("@/lib/documentLayoutObserver", () => ({
  subscribeDocumentLayout: () => () => {},
}));

vi.mock("@/components/boreal/BorealHeroStage", () => ({
  BorealHeroStage: ({
    id,
    children,
  }: {
    id?: string;
    children?: ReactNode;
  }) => (
    <section id={id} tabIndex={-1}>
      {children}
    </section>
  ),
}));

function createSectionLandmark(id: string): HTMLElement {
  const section = document.createElement("section");
  section.id = id;
  section.tabIndex = -1;
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = `${id} action`;
  section.appendChild(button);
  return section;
}

describe("Shared scroll lock & accessible section navigation", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (
      globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }
    ).IS_REACT_ACT_ENVIRONMENT = true;

    scrollToTargetMock.mockReset();
    pauseSmoothScrollMock.mockReset();
    resumeSmoothScrollMock.mockReset();
    routerPushMock.mockReset();

    document.body.style.overflow = "";

    Object.defineProperty(window, "innerWidth", {
      configurable: true,
      writable: true,
      value: 1280,
    });

    vi.spyOn(window, "matchMedia").mockImplementation((query: string) => ({
      matches:
        query === "(min-width: 1024px)" ? window.innerWidth >= 1024 : false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      cb(0);
      return 1;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});

    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    expect(isScrollLocked()).toBe(false);
    container.remove();
    document.body.innerHTML = "";
    document.body.style.overflow = "";
    vi.restoreAllMocks();
  });

  describe("scrollLock helper", () => {
    it("locks and restores body overflow idempotently across nested overlays", () => {
      document.body.style.overflow = "clip";

      const releaseFirst = acquireScrollLock();
      expect(isScrollLocked()).toBe(true);
      expect(document.body.style.overflow).toBe("hidden");
      expect(pauseSmoothScrollMock).toHaveBeenCalledTimes(1);

      const releaseSecond = acquireScrollLock();
      expect(isScrollLocked()).toBe(true);
      expect(document.body.style.overflow).toBe("hidden");
      expect(pauseSmoothScrollMock).toHaveBeenCalledTimes(1);

      // Releasing the first lock must not unlock while the second is active
      releaseFirst();
      releaseFirst(); // idempotent
      expect(isScrollLocked()).toBe(true);
      expect(document.body.style.overflow).toBe("hidden");
      expect(resumeSmoothScrollMock).toHaveBeenCalledTimes(0);

      // Releasing the last lock restores original overflow and resumes smooth scroll
      releaseSecond();
      releaseSecond(); // idempotent
      expect(isScrollLocked()).toBe(false);
      expect(document.body.style.overflow).toBe("clip");
      expect(resumeSmoothScrollMock).toHaveBeenCalledTimes(1);
    });

  });

  describe("navigateToSection utility", () => {
    it("normalizes section IDs and computes responsive header offsets", () => {
      expect(normalizeSectionId("#work")).toBe("work");
      expect(normalizeSectionId("  ##experience  ")).toBe("experience");
      expect(normalizeSectionId("top")).toBe("top");

      expect(getSectionScrollOffset("#top", 375)).toBe(0);
      expect(getSectionScrollOffset("top", 1280)).toBe(0);
      expect(getSectionScrollOffset("#contact", 375)).toBe(-56);
      expect(getSectionScrollOffset("#contact", 1023)).toBe(-56);
      expect(getSectionScrollOffset("#contact", 1024)).toBe(-16);
      expect(getSectionScrollOffset("work", 1280)).toBe(-16);
    });

    it("does not navigate through a separate overlay's lock, then scrolls and focuses once it is released", () => {
      const workSection = createSectionLandmark("work");
      document.body.appendChild(workSection);

      const focusSpy = vi.spyOn(workSection, "focus");
      const replaceStateSpy = vi.spyOn(window.history, "replaceState");

      const release = acquireScrollLock();
      try {
        expect(navigateToSection("#work")).toBeNull();
        expect(document.body.style.overflow).toBe("hidden");
        expect(scrollToTargetMock).not.toHaveBeenCalled();
        expect(replaceStateSpy).not.toHaveBeenCalled();
        expect(focusSpy).not.toHaveBeenCalled();
      } finally {
        release();
      }
      let overflowDuringScroll = "";
      scrollToTargetMock.mockImplementation(() => {
        overflowDuringScroll = document.body.style.overflow;
      });

      const resolved = navigateToSection("#work");

      expect(resolved).toBe(workSection);
      expect(overflowDuringScroll).toBe("");
      expect(isScrollLocked()).toBe(false);
      expect(resumeSmoothScrollMock).toHaveBeenCalledTimes(1);
      expect(scrollToTargetMock).toHaveBeenCalledWith(workSection, {
        offset: -16,
        immediate: undefined,
      });
      expect(replaceStateSpy).toHaveBeenCalledWith(null, "", "#work");
      expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true });
      expect(document.activeElement).toBe(workSection);
    });
  });

  describe("Homepage navigation controls", () => {
    it("desktop SidebarNav jumps to #experience with -16 offset and focuses #experience", () => {
      const experience = createSectionLandmark("experience");
      document.body.appendChild(experience);

      act(() => {
        root.render(
          <BorealAtmosphereProvider>
            <SidebarNav />
          </BorealAtmosphereProvider>,
        );
      });

      const expLink = container.querySelector<HTMLAnchorElement>(
        'aside nav a[href="#experience"]',
      );
      expect(expLink).not.toBeNull();

      act(() => {
        expLink!.click();
      });

      expect(scrollToTargetMock).toHaveBeenCalledWith(experience, {
        offset: -16,
        immediate: undefined,
      });
      expect(window.location.hash).toBe("#experience");
      expect(document.activeElement).toBe(experience);
    });

    it("mobile SidebarNav drawer unlocks scroll and inert synchronously before scrolling to #contact and focusing it", () => {
      window.innerWidth = 375;

      const shell = document.createElement("div");
      shell.className = "site-shell";
      const contact = createSectionLandmark("contact");
      shell.appendChild(contact);
      document.body.appendChild(shell);

      act(() => {
        root.render(
          <BorealAtmosphereProvider>
            <SidebarNav />
          </BorealAtmosphereProvider>,
        );
      });

      const menuToggle = container.querySelector<HTMLButtonElement>(
        'button[aria-label="Open navigation menu"]',
      );
      expect(menuToggle).not.toBeNull();

      act(() => {
        menuToggle!.click();
      });

      expect(document.body.style.overflow).toBe("hidden");
      expect(shell.inert).toBe(true);
      expect(pauseSmoothScrollMock).toHaveBeenCalledTimes(1);

      let overflowDuringScroll = "";
      let inertDuringScroll = true;
      scrollToTargetMock.mockImplementation(() => {
        overflowDuringScroll = document.body.style.overflow;
        inertDuringScroll = shell.inert;
      });

      const mobileContactLink = container.querySelector<HTMLAnchorElement>(
        '#mobile-menu-panel a[href="#contact"]',
      );
      expect(mobileContactLink).not.toBeNull();

      act(() => {
        mobileContactLink!.click();
      });

      expect(overflowDuringScroll).toBe("");
      expect(inertDuringScroll).toBe(false);
      expect(document.body.style.overflow).toBe("");
      expect(shell.inert).toBe(false);
      expect(resumeSmoothScrollMock).toHaveBeenCalledTimes(1);
      expect(scrollToTargetMock).toHaveBeenCalledWith(contact, {
        offset: -56,
        immediate: undefined,
      });
      expect(window.location.hash).toBe("#contact");
      expect(document.activeElement).toBe(contact);
      expect(container.querySelector("#mobile-menu-panel")).toBeNull();
    });

    it("hands off from a mobile drawer to the keyboard palette, restoring or moving focus correctly", async () => {
      window.innerWidth = 375;
      const shell = document.createElement("div");
      shell.className = "site-shell";
      const work = createSectionLandmark("work");
      shell.appendChild(work);
      document.body.appendChild(shell);

      await act(async () => {
        root.render(
          <BorealAtmosphereProvider>
            <SidebarNav />
            <CommandPalette />
          </BorealAtmosphereProvider>,
        );
      });

      const launcher = container.querySelector<HTMLButtonElement>(
        'button[aria-label="Open navigation menu"]',
      )!;
      const openPaletteFromDrawer = async (shortcut: { ctrlKey: true } | { metaKey: true }) => {
        act(() => launcher.click());
        expect(container.querySelector("#mobile-menu-panel")).not.toBeNull();
        expect(shell.inert).toBe(true);
        expect(isScrollLocked()).toBe(true);

        await act(async () => {
          window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ...shortcut }));
        });
        await vi.waitFor(() => {
          expect(container.querySelector('input[role="combobox"]')).not.toBeNull();
        });
        expect(container.querySelector("#mobile-menu-panel")).toBeNull();
        expect(document.body.style.overflow).toBe("hidden");
        expect(shell.inert).toBe(true);
      };

      await openPaletteFromDrawer({ ctrlKey: true });
      const input = container.querySelector<HTMLInputElement>('input[role="combobox"]')!;
      act(() => {
        input.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      });
      expect(launcher.getAttribute("aria-expanded")).toBe("false");
      expect(document.activeElement).toBe(launcher);
      expect(shell.inert).toBe(false);
      expect(isScrollLocked()).toBe(false);

      await openPaletteFromDrawer({ metaKey: true });
      act(() => {
        container.querySelector<HTMLButtonElement>("#cmd-option-section-work")!.click();
      });
      expect(isScrollLocked()).toBe(false);
      expect(shell.inert).toBe(false);
      expect(scrollToTargetMock).toHaveBeenCalledWith(work, {
        offset: -56,
        immediate: undefined,
      });
      expect(document.activeElement).toBe(work);
    });

    it("Hero CTA and HeroWorkBridgeButton scroll to #work and focus #work", () => {
      const work = createSectionLandmark("work");
      document.body.appendChild(work);

      act(() => {
        root.render(
          <BorealAtmosphereProvider>
            <Hero />
            <HeroWorkBridgeButton />
          </BorealAtmosphereProvider>,
        );
      });

      const heroCta = container.querySelector<HTMLAnchorElement>(
        '.winter-actions a[href="#work"]',
      );
      expect(heroCta).not.toBeNull();

      act(() => {
        heroCta!.click();
      });

      expect(scrollToTargetMock).toHaveBeenCalledWith(work, {
        offset: -16,
        immediate: undefined,
      });
      expect(document.activeElement).toBe(work);

      // Move focus away and test HeroWorkBridgeButton
      const bridgeButton = container.querySelector<HTMLButtonElement>("header + button");
      expect(bridgeButton).not.toBeNull();
      bridgeButton!.focus();
      expect(document.activeElement).toBe(bridgeButton);

      scrollToTargetMock.mockClear();

      act(() => {
        bridgeButton!.click();
      });

      expect(scrollToTargetMock).toHaveBeenCalledWith(work, {
        offset: -16,
        immediate: undefined,
      });
      expect(document.activeElement).toBe(work);
    });

    it("CommandPaletteDialog jumps to a section, unlocks scroll, and focuses the section without returning focus to trigger", () => {
      const trigger = document.createElement("button");
      trigger.type = "button";
      trigger.textContent = "Open palette";
      const pageWrapper = document.createElement("div");
      const skills = createSectionLandmark("skills");
      pageWrapper.appendChild(trigger);
      pageWrapper.appendChild(skills);
      document.body.appendChild(pageWrapper);

      trigger.focus();
      expect(document.activeElement).toBe(trigger);

      let isOpen = true;
      const handleClose = () => {
        isOpen = false;
        root.render(null);
      };

      act(() => {
        root.render(
          <BorealAtmosphereProvider>
            <CommandPaletteDialog onClose={handleClose} />
          </BorealAtmosphereProvider>,
        );
      });

      expect(document.body.style.overflow).toBe("hidden");
      expect(pageWrapper.inert).toBe(true);

      let overflowDuringScroll = "";
      scrollToTargetMock.mockImplementation(() => {
        overflowDuringScroll = document.body.style.overflow;
      });

      const skillsOption = container.querySelector<HTMLButtonElement>(
        "#cmd-option-section-skills",
      );
      expect(skillsOption).not.toBeNull();

      act(() => {
        skillsOption!.click();
      });

      expect(isOpen).toBe(false);
      expect(overflowDuringScroll).toBe("");
      expect(document.body.style.overflow).toBe("");
      expect(pageWrapper.inert).toBe(false);
      expect(scrollToTargetMock).toHaveBeenCalledWith(skills, {
        offset: -16,
        immediate: undefined,
      });
      expect(window.location.hash).toBe("#skills");
      expect(document.activeElement).toBe(skills);
    });

    it("CommandPaletteDialog still restores focus to trigger when closed with Escape", () => {
      const trigger = document.createElement("button");
      trigger.type = "button";
      trigger.textContent = "Open palette";
      const pageWrapper = document.createElement("div");
      pageWrapper.appendChild(trigger);
      document.body.appendChild(pageWrapper);

      trigger.focus();
      expect(document.activeElement).toBe(trigger);

      const handleClose = () => {
        root.render(null);
      };

      act(() => {
        root.render(
          <BorealAtmosphereProvider>
            <CommandPaletteDialog onClose={handleClose} />
          </BorealAtmosphereProvider>,
        );
      });

      const input = container.querySelector<HTMLInputElement>(
        'input[role="combobox"]',
      );
      expect(input).not.toBeNull();

      act(() => {
        input!.dispatchEvent(
          new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
        );
      });

      expect(document.body.style.overflow).toBe("");
      expect(pageWrapper.inert).toBe(false);
      expect(document.activeElement).toBe(trigger);
    });

    it("homepage section landmarks define tabIndex={-1} for programmatic focus", () => {
      const pageSource = fs.readFileSync(
        path.resolve(process.cwd(), "src/app/page.tsx"),
        "utf8",
      );
      for (const id of ["work", "experience", "skills", "education", "contact"]) {
        expect(pageSource).toMatch(
          new RegExp(`id="${id}"[\\s\\S]{0,60}tabIndex=\\{-1\\}`),
        );
      }

      const heroStageSource = fs.readFileSync(
        path.resolve(
          process.cwd(),
          "src/components/boreal/BorealHeroStage.tsx",
        ),
        "utf8",
      );
      expect(heroStageSource).toMatch(
        /<section[\s\S]{0,80}id=\{id\}[\s\S]{0,40}tabIndex=\{-1\}/,
      );
    });
  });
});
