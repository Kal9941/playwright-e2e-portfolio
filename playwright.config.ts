import { defineConfig, devices } from '@playwright/test';
import { defineBddProject } from 'playwright-bdd';
import { env } from './src/config/env';
import type { ApiOptions } from './src/fixtures/api';
import { authStateFile, resolveSessionLabel } from './src/support/session';

const isCI = !!process.env.CI;
const BLOB_REPORT = process.env.BLOB_REPORT;

// Resolved once in the runner; workers inherit it (namespaces reports/failures and reports/trace).
process.env.SESSION_LABEL ??= resolveSessionLabel();
// Namespaced by the label, so the teardown project only removes this session's login.
const AUTH_STATE_FILE = authStateFile();

/** API projects share the target; `apiMode` (option fixture) picks the transport. */
const apiUse = (apiMode?: ApiOptions['apiMode']) => ({
  baseURL: env.API_URL,
  extraHTTPHeaders: { Accept: 'application/json' },
  ...(apiMode && { apiMode }),
});

/** BDD API projects run the same features; each one needs its own generated output. */
const bddApiProject = (name: string, outputDir: string) =>
  defineBddProject({
    name,
    features: 'features/api/**/*.feature',
    featuresRoot: 'features/api',
    steps: 'features/steps/api/**/*.ts',
    outputDir,
  });

/** UI projects reuse the session created once by the `setup` project. */
const uiProject = (name: string, device: (typeof devices)[string]) => ({
  name,
  testDir: './tests/ui',
  // `@mobile` specs assert a phone layout: they run only on the mobile projects.
  grepInvert: /@mobile/,
  dependencies: ['setup'],
  use: { ...device, storageState: AUTH_STATE_FILE },
});

// v3 P1-08: phone emulation (viewport, touch, user agent) on the smoke path plus the `@mobile` specs.
// `defaultBrowserType` in the descriptor picks the engine (Pixel → Chromium, iPhone → WebKit).
const mobileProject = (name: string, device: (typeof devices)[string]) => ({
  name,
  testDir: './tests/ui',
  grep: /@smoke|@mobile/,
  dependencies: ['setup'],
  use: { ...device, storageState: AUTH_STATE_FILE },
});

export default defineConfig<ApiOptions>({
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  workers: isCI ? 2 : undefined,
  timeout: 30_000,
  expect: {
    timeout: 5_000,
    // Noise of unknown cause on CI Chromium: 1-16 px in the title and button texts (measured 2026-12-22,
    // ROADMAP P2-06). 20 stays below the smallest change that matters: one price digit = 27 px.
    toHaveScreenshot: { maxDiffPixels: 20 },
    // ARIA trees measured identical on the 3 engines: one file per page, no project/platform suffix.
    toMatchAriaSnapshot: { pathTemplate: '{testDir}/__snapshots__/{testFilePath}/{arg}{ext}' },
  },
  // CI never writes a missing baseline (it would pass silently); the update mode passes --update-snapshots.
  updateSnapshots: isCI ? 'none' : 'missing',
  outputDir: 'test-results',
  globalSetup: './src/support/globalSetup.ts',
  globalTeardown: './src/support/globalTeardown.ts',

  // BLOB_REPORT=<job name> (CI): each job writes one blob, merged once by merge.config.ts.
  // A unique file name keeps shards of different browsers from overwriting each other.
  reporter: BLOB_REPORT
    ? [[isCI ? 'github' : 'list'], ['blob', { outputDir: 'reports/blob', fileName: `${BLOB_REPORT}.zip` }]]
    : [
        [isCI ? 'github' : 'list'],
        ['html', { outputFolder: 'reports/html', open: 'never' }],
        ['junit', { outputFile: 'reports/junit/results.xml' }],
      ],

  use: {
    baseURL: env.BASE_URL,
    // SauceDemo tags its elements with data-test, so getByTestId() targets them directly.
    testIdAttribute: 'data-test',
    // Shorter than the 30s test timeout on purpose: a stuck action fails with its own
    // locator and call log, which the failure trace needs to probe the element.
    actionTimeout: 10_000,
    navigationTimeout: 15_000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    {
      name: 'setup',
      testDir: './tests/setup',
      testMatch: /.*\.setup\.ts/,
      use: { ...devices['Desktop Chrome'] },
      // Runs once every project depending on `setup` has finished.
      teardown: 'cleanup',
    },
    {
      name: 'cleanup',
      testDir: './tests/setup',
      testMatch: /.*\.teardown\.ts/,
    },
    uiProject('chromium', devices['Desktop Chrome']),
    uiProject('firefox', devices['Desktop Firefox']),
    uiProject('webkit', devices['Desktop Safari']),
    mobileProject('mobile-chrome', devices['Pixel 7']),
    mobileProject('mobile-safari', devices['iPhone 15']),
    {
      // v3 P2-02: measured performance budgets on Chromium (CDP throttling is Chromium only). One worker
      // and no retries, so the timings are not shared with other tests and a breach is never retried away.
      name: 'perf',
      testDir: './tests/perf',
      dependencies: ['setup'],
      workers: 1,
      retries: 0,
      fullyParallel: false,
      use: { ...devices['Desktop Chrome'], storageState: AUTH_STATE_FILE },
    },
    {
      // Pure functions of the test framework itself (classifier); no browser, no network.
      name: 'unit',
      testDir: './tests/unit',
    },
    {
      // v3 P1-10: browser capabilities SauceDemo lacks, on a second public target. Chromium only (the
      // capabilities are Playwright's, measured the same on the 3 engines); that host is slower (page
      // loads up to ~11 s measured), hence the longer budgets.
      name: 'extra',
      testDir: './tests/extra',
      timeout: 60_000,
      use: { ...devices['Desktop Chrome'], baseURL: env.EXTRA_URL, actionTimeout: 15_000, navigationTimeout: 30_000 },
    },
    { name: 'api', testDir: './tests/api', use: apiUse() },
    // Same specs on the hermetic in-memory backend: no network (AGENTS.md [R-MOCK]).
    { name: 'api-mock', testDir: './tests/api', use: apiUse('mock') },
    // v2 BDD layer: `npx bddgen` turns features/ into tests under .features-gen/ (git-ignored).
    // UI runs on Chromium only: cross-browser coverage stays with the v1 projects.
    {
      ...defineBddProject({
        name: 'bdd-chromium',
        features: 'features/ui/**/*.feature',
        featuresRoot: 'features/ui',
        steps: 'features/steps/ui/**/*.ts',
        outputDir: '.features-gen/ui',
      }),
      dependencies: ['setup'],
      use: { ...devices['Desktop Chrome'], storageState: AUTH_STATE_FILE },
    },
    {
      // Login scenarios must start logged out (the v1 login.spec opts out with test.use).
      ...defineBddProject({
        name: 'bdd-chromium-guest',
        features: 'features/guest/**/*.feature',
        featuresRoot: 'features/guest',
        steps: 'features/steps/ui/**/*.ts',
        outputDir: '.features-gen/guest',
      }),
      use: { ...devices['Desktop Chrome'], storageState: { cookies: [], origins: [] } },
    },
    { ...bddApiProject('bdd-api', '.features-gen/api'), use: apiUse() },
    { ...bddApiProject('bdd-api-mock', '.features-gen/api-mock'), use: apiUse('mock') },
  ],
});
