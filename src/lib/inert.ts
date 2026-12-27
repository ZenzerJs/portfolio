export interface InertableElement {
  inert: boolean;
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
