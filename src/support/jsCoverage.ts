import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { TestInfo } from '@playwright/test';
import { executedRanges } from './discovery/coverage';

/** Where `JS_COVERAGE=1` runs leave their data for `npm run coverage:report` (P2-03). */
export const JS_COVERAGE_DIR = path.join('reports', 'coverage');

interface CoverageEntry {
  url: string;
  source?: string;
  functions: { ranges: { startOffset: number; endOffset: number; count: number }[] }[];
}

/**
 * Stores one test's executed byte ranges of the app bundle (`raw/<testId>.json`) and, once per bundle
 * version, the bundle source the ranges point into (`bundle-<file name>`).
 */
export function saveBundleCoverage(testInfo: TestInfo, bundle: CoverageEntry): void {
  const rawDir = path.join(JS_COVERAGE_DIR, 'raw');
  mkdirSync(rawDir, { recursive: true });
  const sourceFile = path.join(JS_COVERAGE_DIR, `bundle-${path.basename(new URL(bundle.url).pathname)}`);
  if (bundle.source && !existsSync(sourceFile)) writeFileSync(sourceFile, bundle.source);
  writeFileSync(
    path.join(rawDir, `${testInfo.testId}-${testInfo.retry}.json`),
    JSON.stringify({ url: bundle.url, title: testInfo.titlePath.join(' › '), ranges: executedRanges(bundle.functions) }),
  );
}
