import { GLITCH_LONG_TASK_MIN_MS, PERF_BUDGETS } from '../../src/data/perfBudgets';
import { expect, test } from '../../src/fixtures/ui';

// Same defect as tests/ui/personas/performance-glitch-user.spec.ts, seen from the Performance API.
const GLITCH = {
  type: 'known-defect',
  description: 'performance_glitch_user: 5 s busy loop on every inventory render (AGENTS.md §4.1, P1-01)',
};
const SLOW_RENDER = { timeout: 15_000 };

test.use({ persona: 'performanceGlitch' });

// Proves the inventory budget can fail ([R-AFP]): the same check that passes for standard_user
// in journey.spec must reject this user's render.
test.describe('performance_glitch_user budgets', { tag: ['@perf', '@known-defect'], annotation: GLITCH }, () => {
  test('Should record the inventory busy loop as a long task over the budget', async ({ perf, inventoryPage }) => {
    await perf.observe();

    await inventoryPage.goto();
    await expect(inventoryPage.title).toHaveText('Products', SLOW_RENDER);
    const metrics = await perf.navigation();
    const longTasks = await perf.longTasks();
    const body = JSON.stringify({ ...metrics, longestTask: Math.max(0, ...longTasks) });
    await test.info().attach('perf-metrics', { body, contentType: 'application/json' });

    expect(Math.max(0, ...longTasks)).toBeGreaterThanOrEqual(GLITCH_LONG_TASK_MIN_MS);
    expect(metrics.lcp).not.toBeWithinBudget(PERF_BUDGETS.inventoryLoad.lcp, 'inventory lcp');
  });
});
