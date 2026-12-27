// @vitest-environment happy-dom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  BorealAtmosphereProvider,
  MOTION_PAUSED_STORAGE_KEY,
} from "@/components/boreal/BorealAtmosphereContext";
import { CommandPaletteDialog } from "@/components/layout/CommandPaletteDialog";
import {
  ProjectsFilter,
  type ProjectFilterItem,
} from "@/components/ProjectsFilter";
import { LiveStatusRegion } from "@/components/ui/LiveStatusRegion";

const pushMock = vi.fn();
const copyTextToClipboardMock = vi.fn<() => Promise<boolean>>();

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({
    push: pushMock,
  }),
}));

vi.mock("@/lib/clipboard", () => ({
  copyTextToClipboard: (...args: unknown[]) =>
    copyTextToClipboardMock(...(args as [])),
}));

vi.mock("@/components/boreal/SmoothScrollProvider", () => ({
  pauseSmoothScroll: vi.fn(),
  resumeSmoothScroll: vi.fn(),
  scrollToTarget: vi.fn(),
}));

function setInputValue(input: HTMLInputElement, value: string) {
  const valueSetter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    "value",
  )?.set;
  valueSetter?.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

describe("LiveStatusRegion and dynamic status announcements", () => {
  let container: HTMLDivElement;
  let root: Root;
  let reducedMotion = false;

  beforeEach(() => {
    (
      globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }
    ).IS_REACT_ACT_ENVIRONMENT = true;
    reducedMotion = false;
    pushMock.mockReset();
    copyTextToClipboardMock.mockReset();
    copyTextToClipboardMock.mockResolvedValue(true);
    window.localStorage.removeItem(MOTION_PAUSED_STORAGE_KEY);

    vi.spyOn(window, "matchMedia").mockImplementation((query: string) => ({
      matches: query.includes("prefers-reduced-motion") ? reducedMotion : false,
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
    container.remove();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe("LiveStatusRegion", () => {
    it("mounts a persistent sr-only status region with no text on initial mount", () => {
      act(() => {
        root.render(<LiveStatusRegion message="Initial silent status" />);
      });

      const region = container.querySelector('[role="status"]');
      expect(region).not.toBeNull();
      expect(region?.getAttribute("aria-live")).toBe("polite");
      expect(region?.getAttribute("aria-atomic")).toBe("true");
      expect(region?.classList.contains("sr-only")).toBe(true);
      expect(region?.textContent).toBe("");
    });

    it("announces immediately when debounceMs is 0 and re-announces identical messages on announcementKey change", () => {
      act(() => {
        root.render(<LiveStatusRegion message="" announcementKey={0} />);
      });

      const region = container.querySelector('[role="status"]');
      expect(region?.textContent).toBe("");

      act(() => {
        root.render(
          <LiveStatusRegion
            message="Snowfall turned off"
            announcementKey={1}
          />,
        );
      });

      expect(container.querySelector('[role="status"]')).toBe(region);
      expect(region?.textContent).toBe("Snowfall turned off");
      const firstInnerSpan = region?.querySelector("span");
      expect(firstInnerSpan).not.toBeNull();

      act(() => {
        root.render(
          <LiveStatusRegion
            message="Snowfall turned off"
            announcementKey={2}
          />,
        );
      });

      expect(container.querySelector('[role="status"]')).toBe(region);
      expect(region?.textContent).toBe("Snowfall turned off");
      const secondInnerSpan = region?.querySelector("span");
      expect(secondInnerSpan).not.toBeNull();
      expect(secondInnerSpan).not.toBe(firstInnerSpan);
    });

    it("debounces rapid updates when debounceMs > 0 and clears timers on unmount", () => {
      vi.useFakeTimers();

      act(() => {
        root.render(
          <LiveStatusRegion message="Initial silent" debounceMs={250} />,
        );
      });

      const region = container.querySelector('[role="status"]');
      act(() => {
        vi.advanceTimersByTime(500);
      });
      expect(region?.textContent).toBe("");

      act(() => {
        root.render(
          <LiveStatusRegion message="8 matching commands" debounceMs={250} />,
        );
      });

      act(() => {
        vi.advanceTimersByTime(150);
      });
      expect(region?.textContent).toBe("");

      act(() => {
        root.render(
          <LiveStatusRegion message="2 matching commands" debounceMs={250} />,
        );
      });

      act(() => {
        vi.advanceTimersByTime(200);
      });
      expect(region?.textContent).toBe("");

      act(() => {
        vi.advanceTimersByTime(50);
      });
      expect(region?.textContent).toBe("2 matching commands");

      // Queue another update, then unmount before timer fires.
      act(() => {
        root.render(
          <LiveStatusRegion message="Stale update" debounceMs={250} />,
        );
      });
      act(() => {
        root.unmount();
      });
      act(() => {
        vi.advanceTimersByTime(500);
      });

      expect(container.querySelector('[role="status"]')).toBeNull();
    });
  });

  describe("ProjectsFilter", () => {
    const sampleItems: ProjectFilterItem[] = [
      {
        slug: "ai-agent",
        domain: "AI Systems",
        hasVisual: true,
        node: <article data-testid="ai-1">AI Agent</article>,
      },
      {
        slug: "ai-lab",
        domain: "AI Systems",
        hasVisual: false,
        node: <article data-testid="ai-2">AI Lab</article>,
      },
      {
        slug: "fullstack-app",
        domain: "Full-Stack",
        hasVisual: true,
        node: <article data-testid="fs-1">Full-Stack App</article>,
      },
    ];

    it("announces domain filter counts, zero-result state, and filter reset without moving focus", () => {
      act(() => {
        root.render(<ProjectsFilter items={sampleItems} />);
      });

      const region = container.querySelector('[role="status"]');
      expect(region).not.toBeNull();
      expect(region?.getAttribute("aria-live")).toBe("polite");
      expect(region?.getAttribute("aria-atomic")).toBe("true");
      expect(region?.textContent).toBe("");

      const buttons = Array.from(container.querySelectorAll("button"));
      const aiButton = buttons.find((btn) =>
        btn.textContent?.includes("AI Systems"),
      )!;
      const fullStackButton = buttons.find((btn) =>
        btn.textContent?.includes("Full-Stack"),
      )!;
      const courseworkButton = buttons.find((btn) =>
        btn.textContent?.includes("Coursework"),
      )!;

      act(() => {
        aiButton.focus();
        aiButton.click();
      });

      expect(document.activeElement).toBe(aiButton);
      expect(aiButton.getAttribute("aria-pressed")).toBe("true");
      expect(region?.textContent).toBe("Showing 2 projects in AI Systems.");

      act(() => {
        fullStackButton.focus();
        fullStackButton.click();
      });

      expect(document.activeElement).toBe(fullStackButton);
      expect(region?.textContent).toBe("Showing 1 project in Full-Stack.");

      // Filter to a domain with zero projects.
      act(() => {
        courseworkButton.focus();
        courseworkButton.click();
      });

      expect(document.activeElement).toBe(courseworkButton);
      expect(region?.textContent).toBe(
        "No projects match the Coursework filter.",
      );

      const resetButton = Array.from(container.querySelectorAll("button")).find(
        (btn) => btn.textContent?.trim() === "Reset filter",
      )!;
      expect(resetButton).toBeDefined();

      act(() => {
        resetButton.click();
      });

      expect(region?.textContent).toBe("Showing all 3 projects.");
    });
  });

  describe("CommandPaletteDialog", () => {
    function renderDialog(onClose = vi.fn()) {
      act(() => {
        root.render(
          <BorealAtmosphereProvider>
            <CommandPaletteDialog onClose={onClose} />
          </BorealAtmosphereProvider>,
        );
      });
      return {
        onClose,
        input: container.querySelector(
          'input[role="combobox"]',
        ) as HTMLInputElement,
        getStatusRegions: () =>
          Array.from(container.querySelectorAll('[role="status"]')),
        getOptionById: (id: string) =>
          container.querySelector(
            `#cmd-option-${id}`,
          ) as HTMLButtonElement | null,
      };
    }

    it("mounts silent status regions and announces debounced search counts, empty state, and cleared search without moving focus", () => {
      vi.useFakeTimers();
      const { input, getStatusRegions } = renderDialog();

      const regions = getStatusRegions();
      expect(regions).toHaveLength(2);
      for (const region of regions) {
        expect(region.getAttribute("aria-live")).toBe("polite");
        expect(region.getAttribute("aria-atomic")).toBe("true");
        expect(region.classList.contains("sr-only")).toBe(true);
        expect(region.textContent).toBe("");
      }

      const [, searchRegion] = regions;

      act(() => {
        vi.advanceTimersByTime(500);
      });
      expect(searchRegion.textContent).toBe("");

      // Rapid typing should only announce the final query after 250ms.
      act(() => {
        input.focus();
        setInputValue(input, "a");
      });
      act(() => {
        vi.advanceTimersByTime(100);
      });
      expect(searchRegion.textContent).toBe("");

      act(() => {
        setInputValue(input, "aurora");
      });
      act(() => {
        vi.advanceTimersByTime(200);
      });
      expect(searchRegion.textContent).toBe("");
      expect(document.activeElement).toBe(input);

      act(() => {
        vi.advanceTimersByTime(50);
      });
      expect(searchRegion.textContent).toBe('2 matching commands for "aurora".');
      expect(document.activeElement).toBe(input);

      // Singular match count.
      act(() => {
        setInputValue(input, "snowfall");
      });
      act(() => {
        vi.advanceTimersByTime(250);
      });
      expect(searchRegion.textContent).toBe(
        '1 matching command for "snowfall".',
      );
      expect(document.activeElement).toBe(input);

      // Unmatched query announces the empty state.
      act(() => {
        setInputValue(input, "nonexistent-command-xyz");
      });
      act(() => {
        vi.advanceTimersByTime(250);
      });
      expect(searchRegion.textContent).toBe("No matching commands found.");
      expect(document.activeElement).toBe(input);

      // Clicking Clear search announces restored command count.
      const clearButton = container.querySelector(
        'button[aria-label="Clear search"]',
      ) as HTMLButtonElement;
      expect(clearButton).not.toBeNull();
      act(() => {
        clearButton.click();
      });
      act(() => {
        vi.advanceTimersByTime(250);
      });
      expect(searchRegion.textContent).toMatch(/^Showing all \d+ commands\.$/);
      expect(document.activeElement).toBe(input);
    });

    it("immediately announces email copy outcomes and all four atmosphere toggles", async () => {
      const { input, getStatusRegions, getOptionById } = renderDialog();
      const [actionRegion] = getStatusRegions();

      // Cycle Aurora Intensity (default is balanced 60% -> vivid 100% -> quiet 20%)
      act(() => {
        getOptionById("cycle-aurora")?.click();
      });
      expect(actionRegion.textContent).toBe(
        "Aurora intensity set to Vivid, 100%",
      );
      expect(document.activeElement).toBe(input);

      act(() => {
        getOptionById("cycle-aurora")?.click();
      });
      expect(actionRegion.textContent).toBe(
        "Aurora intensity set to Quiet, 20%",
      );

      // Toggle Snowfall (default is flurry -> still -> flurry)
      act(() => {
        getOptionById("toggle-snow")?.click();
      });
      expect(actionRegion.textContent).toBe("Snowfall turned off");
      expect(document.activeElement).toBe(input);

      act(() => {
        getOptionById("toggle-snow")?.click();
      });
      expect(actionRegion.textContent).toBe("Snowfall turned on");

      // Stoke Cabin Hearth (default is false -> true -> false)
      act(() => {
        getOptionById("stoke-hearth")?.click();
      });
      expect(actionRegion.textContent).toBe("Cabin hearth stoked");
      expect(document.activeElement).toBe(input);

      act(() => {
        getOptionById("stoke-hearth")?.click();
      });
      expect(actionRegion.textContent).toBe("Cabin hearth calmed");

      // Pause / Resume Ambient Motion (normal mode)
      act(() => {
        getOptionById("toggle-motion")?.click();
      });
      expect(actionRegion.textContent).toBe("Ambient motion paused");
      expect(document.activeElement).toBe(input);

      act(() => {
        getOptionById("toggle-motion")?.click();
      });
      expect(actionRegion.textContent).toBe("Ambient motion resumed");

      // Copy Email failure then success
      copyTextToClipboardMock.mockResolvedValueOnce(false);
      await act(async () => {
        getOptionById("copy-email")?.click();
      });
      expect(actionRegion.textContent).toBe("Could not copy email");
      expect(document.activeElement).toBe(input);

      copyTextToClipboardMock.mockResolvedValueOnce(true);
      await act(async () => {
        getOptionById("copy-email")?.click();
      });
      expect(actionRegion.textContent).toBe("Email copied to clipboard");
    });

    it("announces system reduced-motion guard when activating Pause Ambient Motion under osReducedMotion", () => {
      reducedMotion = true;
      const { input, getStatusRegions, getOptionById } = renderDialog();
      const [actionRegion] = getStatusRegions();

      act(() => {
        getOptionById("toggle-motion")?.click();
      });

      expect(actionRegion.textContent).toBe(
        "Ambient motion stays paused by system reduced-motion setting",
      );
      expect(document.activeElement).toBe(input);
    });
  });
});
