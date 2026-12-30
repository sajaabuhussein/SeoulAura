/** Rounds a USD amount to whole cents, as an integer number of cents. */
export function toCents(amount: number): number {
  return Math.round(amount * 100);
}

/**
 * Formats a USD amount: `29` becomes "$29", `29.5` becomes "$29.50".
 * Negative and non-finite amounts format as "$0" (prices are never negative).
 */
export function formatPrice(amount: number): string {
  const cents = Number.isFinite(amount) ? Math.max(0, toCents(amount)) : 0;
  const dollars = Math.floor(cents / 100);
  const remainder = cents % 100;
  return remainder === 0 ? `$${dollars}` : `$${dollars}.${String(remainder).padStart(2, '0')}`;
}
