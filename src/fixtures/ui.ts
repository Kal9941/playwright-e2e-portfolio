import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { test as base } from '@playwright/test';
import { env } from '../config/env';
import { USERS, type Persona } from '../data/users';
import { CartPage } from '../pages/CartPage';
import { CheckoutCompletePage } from '../pages/CheckoutCompletePage';
import { CheckoutInfoPage } from '../pages/CheckoutInfoPage';
import { CheckoutOverviewPage } from '../pages/CheckoutOverviewPage';
import { CatalogLazyLoadPage, CatalogSliderPage, CatalogSpinnerPage } from '../pages/DynamicCatalogPages';
import { InventoryPage } from '../pages/InventoryPage';
import { LoginPage } from '../pages/LoginPage';
import { ProductPage } from '../pages/ProductPage';
import { A11yScanner } from '../support/a11y';
import { recordFailure } from '../support/failureArtifacts';
import { FailureTraceRecorder } from '../support/failureTrace';
import { Inspector } from '../support/inspector';
import { PerfProbe } from '../support/performance';
import { saveBundleCoverage } from '../support/jsCoverage';
import { SAUCE_ASSETS } from '../support/sauceAssets';
import { AUTH_DIR, sessionLabel } from '../support/session';

interface PersonaFixtures {
  /**
   * Option: which SauceDemo account the test runs as (`test.use({ persona: 'problem' })`).
   * `standard` keeps the `setup` project session; any other persona logs in once per worker.
   */
  persona: Persona;
  /** Stored session of the persona for this worker, or `undefined` for `standard`. */
  personaState: string | undefined;
}

export interface UiFixtures {
  loginPage: LoginPage;
  inventoryPage: InventoryPage;
  cartPage: CartPage;
  checkoutInfoPage: CheckoutInfoPage;
  checkoutOverviewPage: CheckoutOverviewPage;
  checkoutCompletePage: CheckoutCompletePage;
  productPage: ProductPage;
  catalogSpinnerPage: CatalogSpinnerPage;
  catalogSliderPage: CatalogSliderPage;
  catalogLazyLoadPage: CatalogLazyLoadPage;
  /** Uncaught page errors (`pageerror`) of this test, in order: asserted by message (P1-01). */
  pageErrors: string[];
  /** The flow's Page Objects as one object, for data-driven specs over `FLOW_PAGES`. */
  flow: Pick<
    UiFixtures,
    'loginPage' | 'inventoryPage' | 'cartPage' | 'checkoutInfoPage' | 'checkoutOverviewPage' | 'checkoutCompletePage'
  >;
  /** axe scan of the current page (P2-01). */
  a11y: A11yScanner;
  /** Performance API timings and CDP throttling of the current page (P2-02). */
  perf: PerfProbe;
  /** Discovery helpers (element inspection, DOM/component snapshots). Diagnostic use only. */
  inspector: Inspector;
  /**
   * Auto fixture: records network/console from the first action and, if the test fails,
   * writes the classified diagnosis, the failure trace and the real DOM (see `failureArtifacts.ts`).
   */
  failureDiagnostics: void;
  /** Auto, opt-in with `JS_COVERAGE=1` (Chromium only): saves the bundle code each test executed (P2-03). */
  jsCoverage: void;
}

/**
 * UI test entry point. Page Objects are injected as fixtures, so specs never
 * instantiate them and each test gets fresh instances bound to its own page.
 */
export const test = base.extend<UiFixtures, PersonaFixtures>({
  persona: ['standard', { option: true, scope: 'worker' }],
  personaState: [
    async ({ persona, browser, playwright }, use, workerInfo) => {
      if (persona === 'standard') return use(undefined);
      // A context built by hand does not get the project's `use` options: apply the ones login needs
      // (data-test ids, baseURL, a bounded action timeout), measured 2026-12-11.
      playwright.selectors.setTestIdAttribute(workerInfo.project.use.testIdAttribute ?? 'data-test');
      // Same folder as the setup session: the `cleanup` teardown removes it with this run's label.
      const file = path.join(AUTH_DIR, sessionLabel(), `${USERS[persona]}-w${workerInfo.workerIndex}.json`);
      mkdirSync(path.dirname(file), { recursive: true });
      const context = await browser.newContext({ baseURL: workerInfo.project.use.baseURL });
      context.setDefaultTimeout(15_000);
      const page = await context.newPage();
      const loginPage = new LoginPage(page);
      await loginPage.goto();
      await loginPage.login(USERS[persona], env.SAUCE_PASSWORD);
      // performance_glitch_user blocks the inventory render for 5 s (AGENTS.md §4.1).
      await page.waitForURL(/\/inventory\.html$/, { timeout: 30_000 });
      await context.storageState({ path: file });
      await context.close();
      await use(file);
    },
    { scope: 'worker', timeout: 60_000 },
  ],
  storageState: async ({ personaState, storageState }, use) => {
    await use(personaState ?? storageState);
  },

  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  inventoryPage: async ({ page }, use) => {
    await use(new InventoryPage(page));
  },
  cartPage: async ({ page }, use) => {
    await use(new CartPage(page));
  },
  checkoutInfoPage: async ({ page }, use) => {
    await use(new CheckoutInfoPage(page));
  },
  checkoutOverviewPage: async ({ page }, use) => {
    await use(new CheckoutOverviewPage(page));
  },
  checkoutCompletePage: async ({ page }, use) => {
    await use(new CheckoutCompletePage(page));
  },
  flow: async ({ loginPage, inventoryPage, cartPage, checkoutInfoPage, checkoutOverviewPage, checkoutCompletePage }, use) => {
    await use({ loginPage, inventoryPage, cartPage, checkoutInfoPage, checkoutOverviewPage, checkoutCompletePage });
  },
  productPage: async ({ page }, use) => {
    await use(new ProductPage(page));
  },
  catalogSpinnerPage: async ({ page }, use) => {
    await use(new CatalogSpinnerPage(page));
  },
  catalogSliderPage: async ({ page }, use) => {
    await use(new CatalogSliderPage(page));
  },
  catalogLazyLoadPage: async ({ page }, use) => {
    await use(new CatalogLazyLoadPage(page));
  },
  pageErrors: async ({ page }, use) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await use(errors);
  },
  a11y: async ({ page }, use) => {
    await use(new A11yScanner(page));
  },
  perf: async ({ page }, use) => {
    await use(new PerfProbe(page));
  },
  inspector: async ({ page }, use, testInfo) => {
    await use(new Inspector(page, testInfo));
  },

  failureDiagnostics: [
    async ({ page }, use, testInfo) => {
      const recorder = new FailureTraceRecorder(page);
      await use();
      await recordFailure(testInfo, { page, recorder });
    },
    { auto: true },
  ],

  jsCoverage: [
    async ({ page, browserName }, use, testInfo) => {
      if (!env.JS_COVERAGE || browserName !== 'chromium') return use();
      await page.coverage.startJSCoverage({ resetOnNavigation: false });
      await use();
      // A test may close its page; no coverage then rather than a teardown error.
      const entries = await page.coverage.stopJSCoverage().catch(() => []);
      const bundle = entries.find((entry) => SAUCE_ASSETS.appBundle.test(entry.url));
      if (bundle) saveBundleCoverage(testInfo, bundle);
    },
    { auto: true },
  ],
});

// Playwright's expect extended with the domain matchers (toShowAmount, toMatchSchema).
export { expect } from '../support/matchers';
