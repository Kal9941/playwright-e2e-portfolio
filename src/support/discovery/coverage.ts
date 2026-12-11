/**
 * JS coverage logic (P2-03): turns Chromium's V8 block coverage of the SauceDemo bundle into executed byte
 * ranges and splits the bundle's `data-test` ids into "render code ran" / "never ran". The site publishes no
 * source map (measured 2026-12-11), so ids are the readable anchor of the minified bundle. Pure functions,
 * self-contained so Node scripts import it directly.
 */

export interface ByteRange {
  start: number;
  end: number;
}

interface V8Function {
  ranges: { startOffset: number; endOffset: number; count: number }[];
}

/**
 * Executed byte ranges of one script. V8 lists a function range first and its nested blocks after it,
 * so painting the ranges in order leaves each byte with the count of its innermost range.
 */
export function executedRanges(functions: V8Function[]): ByteRange[] {
  const end = Math.max(0, ...functions.flatMap((fn) => fn.ranges.map((range) => range.endOffset)));
  const counts = new Int32Array(end);
  for (const fn of functions) for (const range of fn.ranges) counts.fill(range.count, range.startOffset, range.endOffset);
  const result: ByteRange[] = [];
  for (let i = 0; i < end; i++) {
    if (counts[i]! <= 0) continue;
    const last = result.at(-1);
    if (last && last.end === i) last.end = i + 1;
    else result.push({ start: i, end: i + 1 });
  }
  return result;
}

/** Union of range lists (e.g. one per test), sorted and merged. */
export function mergeRanges(lists: ByteRange[][]): ByteRange[] {
  const sorted = lists.flat().sort((a, b) => a.start - b.start);
  const merged: ByteRange[] = [];
  for (const range of sorted) {
    const last = merged.at(-1);
    if (last && range.start <= last.end) last.end = Math.max(last.end, range.end);
    else merged.push({ ...range });
  }
  return merged;
}

export const coveredBytes = (ranges: ByteRange[]): number => ranges.reduce((sum, range) => sum + range.end - range.start, 0);

const ID_LITERAL = /(?:"data-test":|testId:)`([^`$]+)/g;

/** Bundle ids whose literal sits in executed code vs not (a template id is read up to its first `${`). */
export function testIdsByExecution(source: string, ranges: ByteRange[]): { ran: string[]; notRan: string[] } {
  const inRange = (offset: number) => ranges.some((range) => offset >= range.start && offset < range.end);
  const ran = new Set<string>();
  const seen = new Set<string>();
  for (const match of source.matchAll(ID_LITERAL)) {
    seen.add(match[1]!);
    if (inRange(match.index!)) ran.add(match[1]!);
  }
  return { ran: [...ran].sort(), notRan: [...seen].filter((id) => !ran.has(id)).sort() };
}
