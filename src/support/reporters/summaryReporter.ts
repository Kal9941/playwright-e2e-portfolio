import { appendFileSync } from 'node:fs';
import type { FullConfig, FullResult, Reporter, Suite, TestCase } from '@playwright/test/reporter';

export type SummaryOutcome = 'expected' | 'unexpected' | 'flaky' | 'skipped';

export interface SummaryRow {
  project: string;
  title: string;
  outcome: SummaryOutcome;
  /** Classifier category from the `failure-category` annotation of the last attempt. */
  category?: string;
}

const UNCLASSIFIED = 'UNCLASSIFIED';
const COLUMNS: Array<[SummaryOutcome, string]> = [
  ['expected', 'passed'],
  ['unexpected', 'failed'],
  ['flaky', 'flaky'],
  ['skipped', 'skipped'],
];

const escapeCell = (text: string): string => text.replace(/\|/g, '\\|');

const countBy = <T>(items: T[], key: (item: T) => string): Map<string, number> => {
  const counts = new Map<string, number>();
  for (const item of items) counts.set(key(item), (counts.get(key(item)) ?? 0) + 1);
  return counts;
};

/** One row per test: `outcome()` already folds retries into expected / unexpected / flaky / skipped. */
export function toSummaryRow(test: TestCase): SummaryRow {
  const annotation = test.results.at(-1)?.annotations.find((a) => a.type === 'failure-category');
  return {
    project: test.parent.project()?.name ?? '',
    title: test.title,
    outcome: test.outcome(),
    category: annotation?.description?.split(':')[0]?.trim(),
  };
}

/** Markdown for the CI step summary: totals, per-project table and, when red, failures by category. */
export function renderSummary(rows: SummaryRow[], status: string): string {
  const totals = countBy(rows, (r) => r.outcome);
  const lines = [
    `## Playwright summary — ${status}`,
    '',
    COLUMNS.map(([outcome, label]) => `${totals.get(outcome) ?? 0} ${label}`).join(' · '),
    '',
    `| Project | ${COLUMNS.map(([, label]) => label[0]!.toUpperCase() + label.slice(1)).join(' | ')} |`,
    `|---|${COLUMNS.map(() => '---').join('|')}|`,
  ];

  for (const project of new Set(rows.map((r) => r.project))) {
    const counts = countBy(rows.filter((r) => r.project === project), (r) => r.outcome);
    lines.push(`| ${escapeCell(project)} | ${COLUMNS.map(([outcome]) => counts.get(outcome) ?? 0).join(' | ')} |`);
  }

  const failures = rows.filter((r) => r.outcome === 'unexpected');
  if (failures.length > 0) {
    lines.push('', '### Failures by category', '', '| Category | Tests |', '|---|---|');
    for (const [category, count] of countBy(failures, (r) => r.category ?? UNCLASSIFIED)) {
      lines.push(`| ${category} | ${count} |`);
    }
    lines.push('', ...failures.map((r) => `- \`${r.project}\` › ${escapeCell(r.title)}`));
  }

  return `${lines.join('\n')}\n`;
}

/**
 * Writes the summary once over the merged results (wired in `merge.config.ts`, not in the
 * per-job config, so sharded jobs do not each write a partial summary).
 */
export default class SummaryReporter implements Reporter {
  private suite: Suite | undefined;

  onBegin(_config: FullConfig, suite: Suite): void {
    this.suite = suite;
  }

  onEnd(result: FullResult): void {
    const markdown = renderSummary((this.suite?.allTests() ?? []).map(toSummaryRow), result.status);
    const target = process.env.GITHUB_STEP_SUMMARY;
    if (target) appendFileSync(target, markdown);
    else console.log(markdown);
  }

  printsToStdio(): boolean {
    return !process.env.GITHUB_STEP_SUMMARY;
  }
}
