// @vitest-environment happy-dom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, it, expect, afterEach, beforeEach } from "vitest";
import { Experiment } from "@/components/winter/Experiments";
import { getHomepageProjects } from "@/content/projects";
import upstream from "@/content/upstream.json";
import { statSync } from "node:fs";

describe("Winter portfolio", () => {
  const container = document.createElement("div");
  let root: ReturnType<typeof createRoot>;
  beforeEach(() => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    root = createRoot(container);
  });
  afterEach(() => act(() => root.unmount()));
  function show(slug: string) {
    act(() => root.render(<Experiment slug={slug} title={slug} />));
  }
  function click(label: string) {
    const found = Array.from(container.querySelectorAll("button")).find(
      (b) => (b.getAttribute("aria-label") ?? b.textContent) === label,
    );
    expect(found).toBeDefined();
    act(() => found!.click());
  }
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
