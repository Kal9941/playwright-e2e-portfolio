import { defineConfig } from '@playwright/test';

/**
 * Used only by `npx playwright merge-reports --config merge.config.ts reports/blob` (CI `merge`
 * job): one HTML + JUnit for the whole pipeline, and the Markdown step summary written once.
 */
export default defineConfig({
  testDir: '.',
  reporter: [
    ['html', { outputFolder: 'reports/html', open: 'never' }],
    ['junit', { outputFile: 'reports/junit/results.xml' }],
    ['./src/support/reporters/summaryReporter.ts'],
  ],
});
