import { PRODUCTS } from '../../src/data/products';
import { expect, test } from '../../src/fixtures/ui';

const MENU_RACE = {
  type: 'known-defect',
  description: 'SauceDemo side-menu race (AGENTS.md §4.1), handled in HeaderComponent.openMenu()',
};

test.describe('Inventory', () => {
  test.beforeEach(async ({ inventoryPage }) => {
    await inventoryPage.goto();
  });

  test('Should list the full product catalog', { tag: '@smoke' }, async ({ inventoryPage }) => {
    const expectedNames = Object.values(PRODUCTS).map(({ name }) => name);

    await expect(inventoryPage.items).toHaveCount(expectedNames.length);
    await expect(inventoryPage.itemNames).toHaveText(expectedNames.sort(), { useInnerText: true });
  });

  test('Should sort products by price from low to high', async ({ inventoryPage }) => {
    await inventoryPage.sortBy('lohi');

    const prices = await inventoryPage.getPrices();
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
    expect(prices).toHaveLength(Object.keys(PRODUCTS).length);
  });

  test('Should sort products by price from high to low', async ({ inventoryPage }) => {
    await inventoryPage.sortBy('hilo');

    const prices = await inventoryPage.getPrices();
    expect(prices).toEqual([...prices].sort((a, b) => b - a));
    expect(prices).toHaveLength(Object.keys(PRODUCTS).length);
  });

  test('Should sort products by name from Z to A', async ({ inventoryPage }) => {
    await inventoryPage.sortBy('za');

    const expected = Object.values(PRODUCTS)
      .map(({ name }) => name)
      .sort()
      .reverse();
    await expect(inventoryPage.itemNames).toHaveText(expected, { useInnerText: true });
  });

  test(
    'Should log out and return to the login page',
    { tag: '@known-defect', annotation: MENU_RACE },
    async ({ page, inventoryPage, loginPage }) => {
      await inventoryPage.header.logout();

      await expect(loginPage.loginButton).toBeVisible();
      await expect(page).not.toHaveURL(/inventory/);

      // The session must be gone, not just hidden: protected pages redirect again.
      await page.goto('/inventory.html');
      await expect(loginPage.errorMessage).toContainText('when you are logged in');
    },
  );
});
