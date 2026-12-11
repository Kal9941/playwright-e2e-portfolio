/**
 * npm run coverage:report — merges the per-test bundle coverage left by a `JS_COVERAGE=1` Chromium run
 * (P2-03) into one report: % of the SauceDemo bundle the UI suite executes and which `data-test` ids had
 * their render code run or never run. Informational (never fails): the "never ran" list is input for gaps.
 * Report: reports/coverage/summary.md (and the CI step summary).
 */
import { appendFileSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { coveredBytes, mergeRanges, testIdsByExecution, type ByteRange } from '../src/support/discovery/coverage.ts';

const dir = join('reports', 'coverage');
const rawDir = join(dir, 'raw');
if (!existsSync(rawDir)) throw new Error('No reports/coverage/raw: run the UI suite with JS_COVERAGE=1 on Chromium first');

const runs = readdirSync(rawDir).map(
  (name) => JSON.parse(readFileSync(join(rawDir, name), 'utf8')) as { url: string; title: string; ranges: ByteRange[] },
);
// A redeploy during the run would mix two bundles: report the version most tests saw.
const counts = new Map<string, number>();
for (const run of runs) counts.set(run.url, (counts.get(run.url) ?? 0) + 1);
const [url] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]!;
const source = readFileSync(join(dir, `bundle-${basename(new URL(url).pathname)}`), 'utf8');

const ranges = mergeRanges(runs.filter((run) => run.url === url).map((run) => run.ranges));
const { ran, notRan } = testIdsByExecution(source, ranges);
const percent = ((100 * coveredBytes(ranges)) / source.length).toFixed(1);

const markdown = [
  `## JS coverage — ${basename(new URL(url).pathname)}`,
  '',
  `- Tests with coverage: ${runs.length}${counts.size > 1 ? ` (${counts.size} bundle versions seen; reporting the most common)` : ''}`,
  `- Bundle bytes executed: **${percent}%** of ${source.length}`,
  `- \`data-test\` ids whose render code ran: **${ran.length}** of ${ran.length + notRan.length}`,
  `- Never ran (${notRan.length}): ${notRan.map((id) => `\`${id}\``).join(', ')}`,
  '',
].join('\n');

writeFileSync(join(dir, 'summary.md'), markdown);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, markdown);
console.log(markdown);
