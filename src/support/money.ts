/** Rounds to cents, avoiding floating point drift (e.g. 0.1 + 0.2). */
export function toCents(value: number): number {
  return Math.round(value * 100);
}
