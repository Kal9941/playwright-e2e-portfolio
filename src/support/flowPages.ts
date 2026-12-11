import type { FlowPage } from '../data/a11yBaseline';
import { buildCheckoutCustomer } from '../data/factories';
import type { UiFixtures } from '../fixtures/ui';
import type { BasePage } from '../pages/BasePage';

export type FlowFixtures = UiFixtures['flow'];

interface FlowStep {
  name: FlowPage;
  /** Logged-out page: the spec must start without the shared session. */
  guest?: boolean;
  /** Navigates there through the Page Objects, as a user would. */
  open: (f: FlowFixtures) => Promise<void>;
  /** Page Object of the page reached (its `main`/`footer` landmarks). */
  pageObject: (f: FlowFixtures) => BasePage;
}

/**
 * The 6 pages of the purchase flow, each reached through the Page Objects as a user would
 * (cart holds the backpack). Shared by the accessibility and visual specs (P2-01).
 */
export const FLOW_PAGES: FlowStep[] = [
  { name: 'login', guest: true, open: ({ loginPage }) => loginPage.goto(), pageObject: (f) => f.loginPage },
  { name: 'inventory', pageObject: (f) => f.inventoryPage, open: async ({ inventoryPage }) => {
    await inventoryPage.goto();
    await inventoryPage.addToCart('sauce-labs-backpack');
  } },
  { name: 'cart', pageObject: (f) => f.cartPage, open: async ({ inventoryPage }) => {
    await inventoryPage.goto();
    await inventoryPage.addToCart('sauce-labs-backpack');
    await inventoryPage.header.openCart();
  } },
  { name: 'checkout-info', pageObject: (f) => f.checkoutInfoPage, open: async (f) => {
    await FLOW_PAGES[2]!.open(f);
    await f.cartPage.checkout();
  } },
  { name: 'checkout-overview', pageObject: (f) => f.checkoutOverviewPage, open: async (f) => {
    await FLOW_PAGES[3]!.open(f);
    await f.checkoutInfoPage.submit(buildCheckoutCustomer());
  } },
  { name: 'checkout-complete', pageObject: (f) => f.checkoutCompletePage, open: async (f) => {
    await FLOW_PAGES[4]!.open(f);
    await f.checkoutOverviewPage.finish();
  } },
];
