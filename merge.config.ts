import { defineConfig } from '@playwright/test';

/**
 * Used only by `npx playwright merge-reports --config merge.config.ts reports/blob` (CI `merge`
 * job): one HTML + JUnit for the whole pipeline, the Markdown step summary written once, and the
 * Allure results that scripts/allure-report.sh turns into the published report.
 */
export default defineConfig({
  testDir: '.',
  reporter: [
    ['html', { outputFolder: 'reports/html', open: 'never' }],
    // includeRetries: a test that fails and then passes is written as <flakyFailure> or <flakyError>, not as a plain pass.
    ['junit', { outputFile: 'reports/junit/results.xml', includeRetries: true }],
    ['./src/support/reporters/summaryReporter.ts'],
    ['allure-playwright', { resultsDir: 'reports/allure-results' }],
  ],
});
