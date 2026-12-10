import { defineConfig, devices } from '@playwright/test';
import { defineBddProject } from 'playwright-bdd';
import { AUTH_STATE_FILE, env } from './src/config/env';
import { resolveSessionLabel } from './src/support/session';

const isCI = !!process.env.CI;

// Resolved once in the runner; workers inherit it (namespaces reports/failures and reports/trace).
process.env.SESSION_LABEL ??= resolveSessionLabel();

/** UI projects reuse the session created once by the `setup` project. */
const uiProject = (name: string, device: (typeof devices)[string]) => ({
  name,
  testDir: './tests/ui',
  dependencies: ['setup'],
  use: { ...device, storageState: AUTH_STATE_FILE },
});

export default defineConfig({
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  workers: isCI ? 2 : undefined,
  timeout: 30_000,
  expect: { timeout: 5_000 },
  outputDir: 'test-results',
  globalSetup: './src/support/globalSetup.ts',
  globalTeardown: './src/support/globalTeardown.ts',

  reporter: [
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
    },
    uiProject('chromium', devices['Desktop Chrome']),
    uiProject('firefox', devices['Desktop Firefox']),
    uiProject('webkit', devices['Desktop Safari']),
    {
      // Pure functions of the test framework itself (classifier); no browser, no network.
      name: 'unit',
      testDir: './tests/unit',
    },
    {
      name: 'api',
      testDir: './tests/api',
      use: {
        baseURL: env.API_URL,
        extraHTTPHeaders: { Accept: 'application/json' },
      },
    },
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
    {
      ...defineBddProject({
        name: 'bdd-api',
        features: 'features/api/**/*.feature',
        featuresRoot: 'features/api',
        steps: 'features/steps/api/**/*.ts',
        outputDir: '.features-gen/api',
      }),
      use: {
        baseURL: env.API_URL,
        extraHTTPHeaders: { Accept: 'application/json' },
      },
    },
  ],
});
