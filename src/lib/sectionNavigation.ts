import { scrollToTarget } from "@/components/boreal/SmoothScrollProvider";
import { isScrollLocked } from "@/lib/scrollLock";

export const MOBILE_HEADER_BREAKPOINT = 1024;
export const MOBILE_SECTION_OFFSET = -56;
export const DESKTOP_SECTION_OFFSET = -16;

export interface NavigateToSectionOptions {
  /** Explicit scroll offset override; defaults to responsive header offset. */
  offset?: number;
  /** Skip smooth scrolling and jump immediately. */
  immediate?: boolean;
  /** Update the browser URL hash via history.replaceState (default: true). */
  updateHash?: boolean;
  /** Move keyboard focus to the destination section (default: true). */
  focus?: boolean;
}

/**
 * Normalizes a section identifier or fragment string (e.g. `"#work"` or `"work"`)
 * into a bare element ID.
 */
export function normalizeSectionId(id: string): string {
  return id.trim().replace(/^#+/, "");
}

/**
 * Computes the responsive header scroll offset for an in-page section jump:
 * `0` for `#top`, `-56` on viewports under `1024px`, and `-16` on desktop.
 */
export function getSectionScrollOffset(
  id: string,
  viewportWidth?: number,
): number {
  const normalizedId = normalizeSectionId(id);
  if (normalizedId === "top") {
    return 0;
  }

  const width =
    viewportWidth ??
    (typeof window !== "undefined" ? window.innerWidth : MOBILE_HEADER_BREAKPOINT);

  return width < MOBILE_HEADER_BREAKPOINT
    ? MOBILE_SECTION_OFFSET
    : DESKTOP_SECTION_OFFSET;
}

/**
 * Centralized accessible in-page section navigation utility.
 *
 * Normalizes the section ID, synchronously releases any active overlay scroll
 * lock, scrolls to the target with the responsive header offset, updates the
 * URL hash via `history.replaceState`, and moves keyboard focus to the target
 * section using `focus({ preventScroll: true })`.
 */
export function navigateToSection(
  id: string,
  options?: NavigateToSectionOptions,
): HTMLElement | null {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return null;
  }

  const normalizedId = normalizeSectionId(id);
  if (!normalizedId) {
    return null;
  }

  const target = document.getElementById(normalizedId);
  // The initiating overlay must release its own lock and inert landmarks.
  // A section jump must never tear down a different overlay's lock.
  if (!target || isScrollLocked() || target.closest("[inert]")) {
    return null;
  }

  const offset = options?.offset ?? getSectionScrollOffset(normalizedId);
  scrollToTarget(target, {
    offset,
    immediate: options?.immediate,
  });

  if (options?.updateHash !== false) {
    window.history.replaceState(null, "", `#${normalizedId}`);
  }

  if (options?.focus !== false) {
    if (!target.hasAttribute("tabindex") && target.tabIndex < 0) {
      target.setAttribute("tabindex", "-1");
    }
    target.focus({ preventScroll: true });
  }

  return target;
}
