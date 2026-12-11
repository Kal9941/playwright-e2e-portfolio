import { expect, test } from '../../src/fixtures/ui';

// Runs only on the mobile projects (`mobile-chrome` Pixel 7, `mobile-safari` iPhone 15): desktop projects
// skip `@mobile`. Rules measured on the live site 2026-12-11; desktop shows two columns and a 300 px menu.
test.describe('Mobile layout', { tag: '@mobile' }, () => {
  test.beforeEach(async ({ inventoryPage }) => {
    await inventoryPage.goto();
  });

  test('Should stack the catalog in a single column without horizontal scroll', async ({ page, inventoryPage }) => {
    const viewport = page.viewportSize()!;

    const boxes = await inventoryPage.items.evaluateAll((items) => items.map((item) => item.getBoundingClientRect().toJSON()));

    expect(new Set(boxes.map((box) => Math.round(box.x))).size).toBe(1);
    for (const box of boxes) expect(box.width).toBeGreaterThan(viewport.width * 0.8);
    expect(await inventoryPage.hasHorizontalScroll()).toBe(false);
  });

  test('Should open the side menu across the screen by tap and log out', async ({ page, inventoryPage, loginPage }) => {
    const { header } = inventoryPage;

    await header.tapOpenMenu();
    const menu = (await header.menu.boundingBox())!;
    await header.logoutLink.tap();

    expect(menu.width).toBe(page.viewportSize()!.width);
    await expect(loginPage.loginButton).toBeVisible();
  });
});
