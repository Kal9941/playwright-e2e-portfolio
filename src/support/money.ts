/** Parses a currency label such as `Item total: $39.98` or `$29.99` into a number. */
export function parseMoney(text: string): number {
  const match = text.match(/\$?(\d+(?:\.\d{1,2})?)/);
  if (!match?.[1]) {
    throw new Error(`No monetary value found in "${text}"`);
  }
  return Number(match[1]);
}

/** Rounds to cents, avoiding floating point drift (e.g. 0.1 + 0.2). */
export function toCents(value: number): number {
  return Math.round(value * 100);
}
