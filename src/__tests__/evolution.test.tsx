// @vitest-environment happy-dom
import { statSync } from "node:fs";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Timeline } from "@/app/evolution/Timeline";
import { versions, capture, type Section } from "@/app/evolution/versions";
import sitemap from "@/app/sitemap";

describe("Hidden winter trail", () => {
  const container = document.createElement("div");
  let root: ReturnType<typeof createRoot>;
  beforeEach(() => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    document.body.appendChild(container);
    root = createRoot(container);
    act(() => root.render(<Timeline />));
  });
  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });
  function click(name: string) {
    const button = Array.from(container.querySelectorAll("button")).find(
      (node) =>
        (node.getAttribute("aria-label") ?? node.textContent)?.trim() === name,
    );
    expect(button).toBeDefined();
    act(() => button!.click());
  }
  function checkStop(number: number, section: Section) {
    expect(container.querySelector("[aria-current]")?.textContent).toContain(
      versions[number - 1].date,
    );
    expect(
      container.querySelector(".time-details a")?.getAttribute("href"),
    ).toContain(versions[number - 1].commit);
    for (const device of ["desktop", "phone"] as const) {
      const path = capture(number, device, section);
      expect(
        container
          .querySelector(".time-" + device + " img")
          ?.getAttribute("src"),
      ).toBe(path);
      expect(statSync("public" + path).size).toBeGreaterThan(0);
    }
  }

  it("stays off the sitemap and shows the matching pair at each commit", () => {
    expect(sitemap().some(({ url }) => url.includes("/evolution"))).toBe(false);
    for (let i = 1; i <= 5; i++) {
      checkStop(i, "home");
      click("Next version");
    }
    click("Projects");
    for (let i = 5; i > 0; i--) {
      click("Previous version");
      checkStop(i, "work");
    }
  });

  it("leaves the August-only architecture view when moving to another version", () => {
    const buttons =
      container.querySelectorAll<HTMLButtonElement>(".snow-path button");
    act(() => buttons[2].click());
    click("Systems");
    checkStop(3, "systems");
    act(() => {
      buttons[2].focus();
      buttons[2].dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
      );
    });
    expect(document.activeElement).toBe(buttons[3]);
    checkStop(4, "home");
  });
});
