import { test as base } from '@playwright/test';
import { CartPage } from '../pages/CartPage';
import { CheckoutCompletePage } from '../pages/CheckoutCompletePage';
import { CheckoutInfoPage } from '../pages/CheckoutInfoPage';
import { CheckoutOverviewPage } from '../pages/CheckoutOverviewPage';
import { InventoryPage } from '../pages/InventoryPage';
import { LoginPage } from '../pages/LoginPage';
import { A11yScanner } from '../support/a11y';
import { recordFailure } from '../support/failureArtifacts';
import { FailureTraceRecorder } from '../support/failureTrace';
import { Inspector } from '../support/inspector';

export interface UiFixtures {
  loginPage: LoginPage;
  inventoryPage: InventoryPage;
  cartPage: CartPage;
  checkoutInfoPage: CheckoutInfoPage;
  checkoutOverviewPage: CheckoutOverviewPage;
  checkoutCompletePage: CheckoutCompletePage;
  /** The flow's Page Objects as one object, for data-driven specs over `FLOW_PAGES`. */
  flow: Pick<
    UiFixtures,
    'loginPage' | 'inventoryPage' | 'cartPage' | 'checkoutInfoPage' | 'checkoutOverviewPage' | 'checkoutCompletePage'
  >;
  /** axe scan of the current page (P2-01). */
  a11y: A11yScanner;
  /** Discovery helpers (element inspection, DOM/component snapshots). Diagnostic use only. */
  inspector: Inspector;
  /**
   * Auto fixture: records network/console from the first action and, if the test fails,
   * writes the classified diagnosis, the failure trace and the real DOM (see `failureArtifacts.ts`).
   */
  failureDiagnostics: void;
}

/**
 * UI test entry point. Page Objects are injected as fixtures, so specs never
 * instantiate them and each test gets fresh instances bound to its own page.
 */
export const test = base.extend<UiFixtures>({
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
  a11y: async ({ page }, use) => {
    await use(new A11yScanner(page));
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
});

// Playwright's expect extended with the domain matchers (toShowAmount, toMatchSchema).
export { expect } from '../support/matchers';
