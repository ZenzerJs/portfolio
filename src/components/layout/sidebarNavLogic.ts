export interface InertableElement {
  inert: boolean;
}

/**
 * Computes the next element to focus when intercepting Tab / Shift+Tab inside
 * a modal focus trap. Returns `null` when default browser focus movement
 * should proceed unimpeded (or when the container has no focusable elements).
 */
export function resolveFocusTrapTarget<T>(
  focusables: readonly T[],
  activeElement: T | null,
  shiftKey: boolean,
): T | null {
  if (focusables.length === 0) {
    return null;
  }

  const first = focusables[0];
  const last = focusables[focusables.length - 1];

  if (!activeElement || !focusables.includes(activeElement)) {
    return shiftKey ? last : first;
  }

  if (shiftKey && activeElement === first) {
    return last;
  }

  if (!shiftKey && activeElement === last) {
    return first;
  }

  return null;
}

/**
 * Marks each unique element inert while preserving its prior `inert` state.
 * Returns an idempotent cleanup function that restores every element's
 * original `inert` value.
 */
export function applyInertToElements(
  elements: Iterable<InertableElement>,
): () => void {
  const seen = new Set<InertableElement>();
  const saved: Array<{ element: InertableElement; previousInert: boolean }> =
    [];

  for (const element of elements) {
    if (seen.has(element)) continue;
    seen.add(element);
    saved.push({ element, previousInert: Boolean(element.inert) });
    element.inert = true;
  }

  let restored = false;
  return () => {
    if (restored) return;
    restored = true;
    for (const { element, previousInert } of saved) {
      element.inert = previousInert;
    }
  };
}

/**
 * Determines whether focus should be restored to the mobile menu toggle button
 * after closing the drawer. Skips restoration on desktop viewports (>= 1024px)
 * where the mobile toggle button is hidden.
 */
export function shouldRestoreMenuFocus(
  restoreFocus: boolean,
  isDesktopViewport: boolean,
): boolean {
  return restoreFocus && !isDesktopViewport;
}
