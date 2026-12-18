import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const readSource = (relativePath: string) =>
  fs.readFileSync(path.resolve(process.cwd(), relativePath), "utf8");

describe("Unified focus-ring architecture", () => {
  it("defines container :has() rules, inset fallback, transparent forced-colors outline, and un-gated focus styles in globals.css", () => {
    const css = readSource("src/app/globals.css");

    // Shared focus-ring container & target fallback
    expect(css).toContain(".focus-ring-target:focus-visible");
    expect(css).toContain("outline: 2px solid transparent;");
    expect(css).toContain("box-shadow: inset 0 0 0 2px var(--accent);");
    expect(css).toContain("@supports selector(:has(*))");
    expect(css).toContain(
      ".focus-ring-container:has(> .focus-ring-target:focus-visible)",
    );

    // Command palette inset focus ring
    expect(css).toContain(".command-palette-input:focus-visible");

    // Aurora slider does not strip outline and uses two-color focus indicator on both engines
    expect(css).not.toMatch(/\.aurora-slider[\s\S]*?outline:\s*none/);
    expect(css).toContain(".aurora-slider:focus-visible::-webkit-slider-thumb");
    expect(css).toContain(".aurora-slider:focus-visible::-moz-range-thumb");
    expect(css).toContain("0 0 0 2px #080b12");
    expect(css).toContain("0 0 0 4px var(--accent)");

    // Hover-only media query must not gate :focus-within or :focus-visible
    const hoverMediaMatch = css.match(
      /@media\s*\(hover:\s*hover\)\s*and\s*\(pointer:\s*fine\)\s*\{([\s\S]*?)\n  \}/,
    );
    expect(hoverMediaMatch).not.toBeNull();
    expect(hoverMediaMatch![1]).not.toContain(":focus-within");
    expect(hoverMediaMatch![1]).not.toContain(":focus-visible");
  });

  it("wires focus-ring-container and focus-ring-target on ProjectCard, ProjectTextRow, and ProjectShowcaseStage", () => {
    for (const file of [
      "src/components/ProjectCard.tsx",
      "src/components/ProjectTextRow.tsx",
      "src/components/case-studies/ProjectShowcaseStage.tsx",
    ]) {
      const source = readSource(file);
      expect(source, `${file} missing focus-ring-container`).toContain(
        "focus-ring-container",
      );
      expect(source, `${file} missing focus-ring-target`).toContain(
        "focus-ring-target",
      );
      expect(source, `${file} should preserve overflow-hidden`).toContain(
        "overflow-hidden",
      );
    }
  });

  it("removes focus:outline-none from CommandPalette combobox input", () => {
    const commandPalette = readSource(
      "src/components/layout/CommandPaletteDialog.tsx",
    );
    expect(commandPalette).not.toContain("focus:outline-none");
    expect(commandPalette).toContain("command-palette-input");
  });
});
