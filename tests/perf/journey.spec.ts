import { buildCheckoutCustomer } from '../../src/data/factories';
import { PERF_BUDGETS, THROTTLE_PROFILES } from '../../src/data/perfBudgets';
import { PRODUCTS } from '../../src/data/products';
import { expect, test, type UiFixtures } from '../../src/fixtures/ui';
import type { NavigationMetrics } from '../../src/support/performance';
import { toCents } from '../../src/support/money';

/** Every measured value goes into the report, so each CI run is a measurement for the budgets. */
async function attachMetrics(metrics: Record<string, number> | NavigationMetrics): Promise<void> {
  const body = JSON.stringify(metrics);
  test.info().annotations.push({ type: 'perf-metrics', description: body });
  await test.info().attach('perf-metrics', { body, contentType: 'application/json' });
}

/** The smoke purchase: inventory → backpack → cart → checkout → order confirmation. */
async function purchase({ inventoryPage, cartPage, checkoutInfoPage, checkoutOverviewPage, checkoutCompletePage }: UiFixtures['flow']) {
  await inventoryPage.goto();
  await inventoryPage.addToCart('sauce-labs-backpack');
  await inventoryPage.header.openCart();
  await cartPage.checkout();
  await checkoutInfoPage.submit(buildCheckoutCustomer());
  await checkoutOverviewPage.finish();
  await expect(checkoutCompletePage.completeHeader).toHaveText('Thank you for your order!');
}

// Serial on one worker (project `perf`): the unthrottled journey runs right after the throttled one,
// so a throttling leak into the next page would put it over the throttled floor.
test.describe('Performance budgets', { tag: '@perf' }, () => {
  test('Should load the inventory within the navigation and paint budget', async ({ perf, inventoryPage }) => {
    await perf.observe();

    await inventoryPage.goto();
    await expect(inventoryPage.title).toHaveText('Products');
    const metrics = await perf.navigation();
    await attachMetrics(metrics);

    for (const key of Object.keys(PERF_BUDGETS.inventoryLoad) as (keyof NavigationMetrics)[]) {
      expect.soft(metrics[key]).toBeWithinBudget(PERF_BUDGETS.inventoryLoad[key], `inventory ${key}`);
    }
  });

  test('Should keep the smoke journey within the throttled budget on a slow network', async ({ perf, flow }) => {
    await perf.throttle(THROTTLE_PROFILES.slowNetwork);

    const journeyMs = await perf.measure('throttled purchase', () => purchase(flow));
    await attachMetrics({ journeyMs });

    expect(journeyMs).toBeWithinBudget(PERF_BUDGETS.throttledSmokeMs, 'purchase on a slow network');
  });

  test('Should complete the checkout journey within budget', async ({ perf, flow }) => {
    const journeyMs = await perf.measure('purchase', () => purchase(flow));
    await attachMetrics({ journeyMs });

    expect(journeyMs).toBeWithinBudget(PERF_BUDGETS.checkoutJourneyMs, 'purchase');
    // A slow-network leak from the previous test would put it over the throttled floor.
    expect(journeyMs, 'unthrottled purchase vs the throttled floor').toBeLessThan(PERF_BUDGETS.throttledJourneyFloorMs);
  });

  test('Should keep sorting the catalog within budget with a 4× slower CPU', async ({ perf, inventoryPage }) => {
    const descending = Object.values(PRODUCTS).map((product) => toCents(product.price)).sort((a, b) => b - a);
    await inventoryPage.goto();
    await expect(inventoryPage.title).toHaveText('Products');
    await perf.throttle(THROTTLE_PROFILES.slowCpu);

    const sortMs = await perf.measure('sort high→low', () => inventoryPage.sortBy('hilo'));
    await attachMetrics({ sortMs });

    await expect.poll(async () => (await inventoryPage.getPrices()).map(toCents)).toEqual(descending);
    expect(sortMs).toBeWithinBudget(PERF_BUDGETS.cpuSortMs, 'sort on a 4× slower CPU');
  });
});
