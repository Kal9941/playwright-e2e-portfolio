import { env } from '../../../src/config/env';
import { PRODUCTS } from '../../../src/data/products';
import { USERS } from '../../../src/data/users';
import { expect, test } from '../../../src/fixtures/ui';
import { toCents } from '../../../src/support/money';

// Source rule (saucelabs/sample-app-web): every inventory render of this user runs a 5 s busy loop.
const GLITCH = {
  type: 'known-defect',
  description: 'performance_glitch_user: 5 s busy loop on every inventory render (AGENTS.md §4.1, P1-01)',
};
// Relative to a standard_user login in the same test, never an absolute boundary ([R-TIMELESS]).
const MIN_EXTRA_MS = 4_000;
const SLOW_RENDER = { timeout: 15_000 };

test.use({ persona: 'performanceGlitch' });

test.describe('performance_glitch_user', { tag: '@known-defect', annotation: GLITCH }, () => {
  test.describe('login', () => {
    test.use({ storageState: { cookies: [], origins: [] } });

    test('Should log in seconds slower than the standard user', async ({ page, loginPage, inventoryPage }) => {
      const timedLogin = async (username: string) => {
        await loginPage.goto();
        const start = Date.now();
        await loginPage.login(username, env.SAUCE_PASSWORD);
        await expect(inventoryPage.title).toHaveText('Products', SLOW_RENDER);
        return Date.now() - start;
      };
      const standardMs = await timedLogin(USERS.standard);
      await page.context().clearCookies();

      const glitchMs = await timedLogin(USERS.performanceGlitch);

      expect(glitchMs - standardMs).toBeGreaterThanOrEqual(MIN_EXTRA_MS);
    });
  });

  test('Should sort by price once the delay is over', async ({ inventoryPage }) => {
    const ascending = Object.values(PRODUCTS).map((product) => toCents(product.price)).sort((a, b) => a - b);
    await inventoryPage.goto();
    // Opening and sorting block the page 5 s each: sorting before the first render is over needs ~10.1 s in one
    // action, over the 10 s action timeout (measured 2026-12-22).
    await expect(inventoryPage.title).toHaveText('Products', SLOW_RENDER);

    await inventoryPage.sortBy('lohi');

    await expect.poll(async () => (await inventoryPage.getPrices()).map(toCents), SLOW_RENDER).toEqual(ascending);
  });
});
