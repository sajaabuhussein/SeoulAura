/**
 * Section marker read by the visual-comparison harness (`tests/visual`). It only exists in the
 * `visual` build mode; in production the condition is a constant and the attribute is dropped.
 */
export function visualSection(name: string): { 'data-vs'?: string } {
  return import.meta.env.MODE === 'visual' ? { 'data-vs': name } : {};
}
