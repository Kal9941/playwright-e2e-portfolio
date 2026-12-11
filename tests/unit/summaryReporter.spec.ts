import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { expect, test } from '@playwright/test';
import type { FullConfig, FullResult, Suite, TestCase } from '@playwright/test/reporter';
import SummaryReporter, { renderSummary, toSummaryRow, type SummaryRow } from '../../src/support/reporters/summaryReporter';

const row = (project: string, outcome: SummaryRow['outcome'], extra: Partial<SummaryRow> = {}): SummaryRow => ({
  project,
  title: `Should do something on ${project}`,
  outcome,
  ...extra,
});

/** Pins the Markdown written to the CI step summary by the merge job (P1-07). */
test.describe('Summary reporter', () => {
  test('Should total outcomes and list them per project', () => {
    const rows = [row('chromium', 'expected'), row('chromium', 'expected'), row('api', 'skipped'), row('webkit', 'flaky')];

    const md = renderSummary(rows, 'passed');

    expect(md).toContain('## Playwright summary — passed');
    expect(md).toContain('2 passed · 0 failed · 1 flaky · 1 skipped');
    expect(md).toContain('| chromium | 2 | 0 | 0 | 0 |');
    expect(md).toContain('| api | 0 | 0 | 0 | 1 |');
    expect(md).toContain('| webkit | 0 | 0 | 1 | 0 |');
  });

  test('Should count a retried test once as flaky', () => {
    const title = 'Should keep the cart after a page reload';
    const retried = {
      title,
      outcome: () => 'flaky',
      parent: { project: () => ({ name: 'webkit' }) },
      results: [
        { annotations: [{ type: 'failure-category', description: 'TIMEOUT: Test timeout' }] },
        { annotations: [] },
      ],
    } as unknown as TestCase;

    const summaryRow = toSummaryRow(retried);

    expect(summaryRow).toEqual({ project: 'webkit', title, outcome: 'flaky', category: undefined });
    expect(renderSummary([summaryRow], 'passed')).toContain('0 passed · 0 failed · 1 flaky · 0 skipped');
  });

  test('Should group failures by classifier category', () => {
    const rows = [
      row('chromium', 'unexpected', { category: 'ELEMENT_NOT_FOUND' }),
      row('webkit', 'unexpected', { category: 'ELEMENT_NOT_FOUND' }),
      row('firefox', 'unexpected', { category: 'TIMEOUT' }),
    ];

    const md = renderSummary(rows, 'failed');

    expect(md).toContain('### Failures by category');
    expect(md).toContain('| ELEMENT_NOT_FOUND | 2 |');
    expect(md).toContain('| TIMEOUT | 1 |');
    expect(md).toContain('`firefox` › Should do something on firefox');
  });

  test('Should list a failure without annotation as UNCLASSIFIED', () => {
    const md = renderSummary([row('api', 'unexpected')], 'failed');

    expect(md).toContain('| UNCLASSIFIED | 1 |');
  });

  test('Should omit the failures section when nothing failed', () => {
    const md = renderSummary([row('chromium', 'expected'), row('api', 'flaky')], 'passed');

    expect(md).not.toContain('Failures by category');
  });

  test('Should flag the summary as incomplete when expected blobs are missing', () => {
    const md = renderSummary([row('chromium', 'expected')], 'passed', ['ui-webkit-2', 'bdd']);

    expect(md).toContain('## Playwright summary — incomplete');
    expect(md).not.toContain('— passed');
    expect(md).toContain('Missing results from: `ui-webkit-2`, `bdd`');
  });

  test('Should append to the step summary and read missing blobs from the environment', () => {
    const file = join(test.info().outputPath(), 'summary.md');
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, 'previous step\n');
    process.env.GITHUB_STEP_SUMMARY = file;
    process.env.MISSING_BLOBS = 'api';
    const reporter = new SummaryReporter();

    try {
      reporter.onBegin({} as FullConfig, { allTests: () => [] } as unknown as Suite);
      reporter.onEnd({ status: 'passed' } as FullResult);
    } finally {
      delete process.env.GITHUB_STEP_SUMMARY;
      delete process.env.MISSING_BLOBS;
    }

    const written = readFileSync(file, 'utf8');
    expect(written.startsWith('previous step\n')).toBe(true);
    expect(written).toContain('## Playwright summary — incomplete');
    expect(written).toContain('Missing results from: `api`');
  });

  test('Should escape pipes in test titles', () => {
    const md = renderSummary([row('chromium', 'unexpected', { title: 'Should reject a | b' })], 'failed');

    expect(md).toContain('Should reject a \\| b');
  });
});
