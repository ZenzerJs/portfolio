// @vitest-environment happy-dom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, it, expect, afterEach, beforeEach, vi } from "vitest";
import { DemoSession } from "@/components/winter/DemoSession";
import { Experiment } from "@/components/winter/Experiments";
import { getHomepageProjects } from "@/content/projects";
import { stackIntegrity } from "@/components/winter/Stack";
import { DemoNavigator, demos } from "@/components/winter/DemoNavigator";
import { Playground } from "@/components/winter/Playground";
import { BorealAtmosphereProvider } from "@/components/boreal/BorealAtmosphereContext";
import upstream from "@/content/upstream.json";
import { createHash } from "node:crypto";
import { readFileSync, statSync } from "node:fs";

describe("Winter portfolio", () => {
  const container = document.createElement("div");
  let root: ReturnType<typeof createRoot>;
  beforeEach(() => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    root = createRoot(container);
  });
  afterEach(() => {
    act(() => root.unmount());
    vi.unstubAllGlobals();
  });
  function show(slug: string) {
    act(() => root.render(<Experiment slug={slug} title={slug} />));
  }
  function click(label: string) {
    const found = Array.from(container.querySelectorAll("button")).find(
      (b) => (b.getAttribute("aria-label") ?? b.textContent)?.trim() === label,
    );
    expect(found).toBeDefined();
    act(() => found!.click());
  }
  function openGallery() {
    act(() =>
      root.render(
        <BorealAtmosphereProvider>
          <Playground />
        </BorealAtmosphereProvider>,
      ),
    );
  }
  it("keeps the map in the same order as the four studies and four side demos", () => {
    const slugs = demos.map((d) => d.slug);
    expect(slugs.slice(0, 4)).toEqual(getHomepageProjects().map((p) => p.slug));
    expect(new Set(slugs).size).toBe(8);
    openGallery();
    expect(
      Array.from(
        container.querySelectorAll(".chooser button"),
        (button) => button.textContent,
      ),
    ).toEqual(demos.slice(4).map((d) => d.title));
  });
  it("wraps navigator steps and selects the matching side demo", () => {
    const oldUrl = location.href;
    try {
      act(() =>
        root.render(
          <BorealAtmosphereProvider>
            <DemoNavigator>
              <Playground />
            </DemoNavigator>
          </BorealAtmosphereProvider>,
        ),
      );
      click("Previous demo");
      expect(container.querySelector(".side-show")?.id).toBe(
        "demo-wc26-travel-mapper",
      );
      click("Next demo");
      expect(container.querySelector(".trail-open strong")?.textContent).toBe(
        "ResumeForge",
      );
      click("Jump to NoteCreator");
      expect(container.querySelector(".side-show")?.id).toBe(
        "demo-note-creator",
      );
      expect(
        container.querySelector(".chooser [aria-pressed=true]")?.textContent,
      ).toBe("NoteCreator");
      click("Arcane Handcasting");
      expect(container.querySelector(".trail-open strong")?.textContent).toBe(
        "Arcane Handcasting",
      );
      expect(location.hash).toBe("#demo-arcane-hand-casting");
    } finally {
      history.replaceState(null, "", oldUrl);
    }
  });
  it("keeps replay position and costs across route remounts", () => {
    function route(home: boolean) {
      act(() =>
        root.render(
          <BorealAtmosphereProvider>
            <DemoSession>
              <Experiment
                key={String(home)}
                navigable={home}
                slug="ripple"
                title="Ripple"
              />
            </DemoSession>
          </BorealAtmosphereProvider>,
        ),
      );
    }
    route(true);
    click("Worst day");
    const day = container.querySelector("time")?.textContent;
    click("Trading costs");
    expect(container.querySelector(".explain-cost")?.getAttribute("href")).toBe(
      "/projects/ripple",
    );
    route(false);
    expect(container.textContent).toContain("$282.25");
    route(true);
    expect(container.querySelector(".explain-cost")).toBeTruthy();
    click("Final equity");
    expect(container.querySelector("time")?.textContent).toBe(day);
  });
  it("requires independent picks on the separate edges", () => {
    show("open-math-lab");
    click("Try separate edges");
    expect(container.querySelector('[aria-label="Shared vertex"]')).toBeNull();
    click("Left vertex 1");
    expect(container.textContent).not.toContain("Solved.");
    click("Right vertex 3");
    expect(container.textContent).toContain("Solved.");
  });
  it("restores side demo answers and hand poses after switching projects", () => {
    act(() =>
      root.render(
        <BorealAtmosphereProvider>
          <DemoSession>
            <Playground />
          </DemoSession>
        </BorealAtmosphereProvider>,
      ),
    );
    for (const name of ["Ember", "Frost", "Void"]) {
      click(name);
      click("Cast a spell");
    }
    expect(container.textContent).toContain("Triad cast");
    click("NoteCreator");
    click("Sample notes");
    click("Typeset card");
    click("Reveal answer");
    click("Arcane Handcasting");
    expect(container.textContent).toContain("Void Singularity");
    click("NoteCreator");
    expect(container.textContent).toContain("3x² + 2");
  });
  it("casts the selected spell without needing a camera", () => {
    openGallery();
    click("Frost");
    click("Cast a spell");
    expect(container.textContent).toContain("Frost · 1 cast");
  });
  it("hides answers when switching flashcards", () => {
    openGallery();
    click("NoteCreator");
    click("Reveal answer");
    expect(container.textContent).toContain("3x² + 2");
    click("Next card →");
    expect(container.textContent).toContain("Calculate the dot product");
    expect(container.textContent).toContain("Reveal answer");
  });
  it("loads the reviewed Stacktris output with its two-stage finale", () => {
    const fetchBoard = vi.fn(() => new Promise<Response>(() => {}));
    vi.stubGlobal("fetch", fetchBoard);
    openGallery();
    click("Stacktris");
    expect(fetchBoard).toHaveBeenCalledWith(
      "/winter/stack.svg",
      expect.objectContaining({ integrity: stackIntegrity }),
    );
    const board = readFileSync("public/winter/stack.svg");
    const hash = createHash("sha256").update(board).digest("base64");
    expect(stackIntegrity).toBe("sha256-" + hash);
    expect(board.toString()).toContain("lc-flash-s1");
    expect(container.textContent).toContain("Finale");
    expect(container.querySelector(".stack-board")).toBeTruthy();
  });
  it("leaves the original available if the inline board fails to load", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Unavailable")));
    openGallery();
    await act(async () => click("Stacktris"));
    expect(
      container.querySelector(".stack-original")?.getAttribute("href"),
    ).toBe("/winter/stack.svg");
    expect(container.textContent).toContain("View the board on GitHub");
    expect(container.querySelector(".builder button")).toBeNull();
  });
  it("reverses the selected cities without changing their distance", () => {
    openGallery();
    click("WC26 Travel Mapper");
    const selects = container.querySelectorAll("select");
    expect(selects[0].options.length).toBe(16);
    const before = Array.from(selects, (s) => s.value);
    const distance = container.querySelector(".trip b")?.textContent;
    click("Swap cities");
    expect(Array.from(selects, (s) => s.value)).toEqual(before.reverse());
    expect(container.querySelector(".trip b")?.textContent).toBe(distance);
  });
  it("can scrub equity to a published session and reset it", () => {
    show("ripple");
    const input = container.querySelector("input")!;
    act(() => {
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      )!.set!.call(input, "194");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(container.textContent).toContain("2022-12-19");
    expect(container.textContent).toContain("$12,539.58");
    click("Reset");
    expect(container.textContent).toContain("2026-11-04");
  });
  it("renders four curated experiments and unique upstream merges", () => {
    expect(getHomepageProjects().map((p) => p.slug)).toEqual([
      "resumeforge",
      "ai-lab",
      "ripple",
      "open-math-lab",
    ]);
    expect(new Set(upstream.map((p) => p.repo + p.number)).size).toBe(
      upstream.length,
    );
  });
  it("pairs each live interface with a high-resolution phone capture", () => {
    const previews = getHomepageProjects().filter((p) => p.image);
    expect(previews.map((p) => p.slug)).toEqual([
      "resumeforge",
      "ai-lab",
      "ripple",
    ]);
    for (const { image } of previews) {
      const file = "public" + image;
      const dimensions = (path: string) => {
        const png = readFileSync(path);
        return [png.readUInt32BE(16), png.readUInt32BE(20)];
      };
      const workspace = file.replace("/interfaces/", "/workspaces/");
      expect(dimensions(workspace)).toEqual([1440, 960]);
      expect(dimensions(workspace.replace(".png", "-mobile.png"))).toEqual([
        780, 1560,
      ]);
      expect(dimensions(file)).toEqual([1440, 960]);
      expect(dimensions(file.replace(".png", "-mobile.png"))).toEqual([
        780, 1560,
      ]);
    }
  });
  it("keeps portrait artwork small", () => {
    const bytes = [
      "portrait",
      "ridge-small",
      "lodge-small",
      "pines-small",
    ].reduce(
      (sum, name) => sum + statSync("public/winter/" + name + ".webp").size,
      0,
    );
    expect(bytes).toBeLessThan(180000);
  });
  it("blocks a fabricated claim and lets the reader revert it", () => {
    show("resumeforge");
    click("Add a claim");
    expect(container.textContent).toContain("Blocked");
    click("Cited edit");
    expect(container.textContent).toContain("Supported");
  });
  it("shows paired estimates for a different agent run", () => {
    show("ai-lab");
    click("EXP-001");
    expect(container.textContent).toContain("$0.0747");
    expect(container.textContent).toContain("$0.2247");
  });
  it("distinguishes replay trading costs from final equity", () => {
    show("ripple");
    expect(container.textContent).toContain("$18,584.40");
    click("Trading costs");
    expect(container.textContent).toContain("$402.32");
  });
  it("counts the two edges independently, including their shared vertex", () => {
    show("open-math-lab");
    click("Reset");
    click("Left vertex 1");
    expect(container.textContent).toContain("1 of 2 edges hit");
    click("Right vertex 2");
    expect(container.textContent).toContain("2 of 2 edges hit");
    click("Reset");
    click("Shared vertex");
    expect(container.textContent).toContain("1 selected · 2 of 2 edges hit");
  });
});
