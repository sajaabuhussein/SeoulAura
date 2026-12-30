/**
 * Path of the scalloped edge used under the hero sections and above the footer. Copied from the
 * design's own `wave()` function: `n` scallops across a 1440-wide box of height `h`.
 */
export function wavePath(n: number, h: number, base: number, amp: number): string {
  const w = 1440;
  const sw = w / n;
  let d = `M0,${String(h)} V${String(base)}`;
  for (let k = 0; k < n; k++) {
    d += ` Q${String(sw * (k + 0.5))},${String(base - amp)} ${String(sw * (k + 1))},${String(base)}`;
  }
  return `${d} V${String(h)} Z`;
}
