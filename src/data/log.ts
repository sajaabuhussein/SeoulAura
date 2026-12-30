/**
 * The only place that talks to `console` (ESLint forbids it elsewhere). Events carry a short
 * machine-readable `event` and `reason`; never pass stored values, ids typed by users or PII.
 */
type Fields = Readonly<Record<string, string | number | boolean>>;

/** Records a recoverable problem, e.g. a corrupt storage value that was reset. */
export function logWarn(event: string, fields: Fields = {}): void {
  console.warn('[seoul-aura]', { event, ...fields });
}

/** Records a failure the user can notice, e.g. a write that could not be saved. */
export function logError(event: string, fields: Fields = {}): void {
  console.error('[seoul-aura]', { event, ...fields });
}
