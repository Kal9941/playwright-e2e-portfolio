/** The 6 pages of the purchase flow covered by the accessibility and visual layers (P2-01). */
export type FlowPage = 'login' | 'inventory' | 'cart' | 'checkout-info' | 'checkout-overview' | 'checkout-complete';

/**
 * axe rule ids SauceDemo violates today, per page (measured 2026-12-11, identical on Chromium,
 * Firefox and WebKit, all `moderate`). Compared exactly: a new violation fails, and so does one the
 * site fixes, so this list only changes on purpose.
 */
export const A11Y_BASELINE: Record<FlowPage, readonly string[]> = {
  login: ['page-has-heading-one', 'region'],
  inventory: ['page-has-heading-one'],
  cart: ['page-has-heading-one'],
  'checkout-info': ['page-has-heading-one'],
  'checkout-overview': ['page-has-heading-one'],
  'checkout-complete': ['page-has-heading-one'],
};
