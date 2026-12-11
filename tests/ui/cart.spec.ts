import { PRODUCTS } from '../../src/data/products';
import { expect, test } from '../../src/fixtures/ui';

test.describe('Shopping cart', () => {
  test.beforeEach(async ({ inventoryPage }) => {
    await inventoryPage.goto();
  });

  test('Should add an item and show it in the cart', { tag: '@smoke' }, async ({ inventoryPage, cartPage }) => {
    await inventoryPage.addToCart('sauce-labs-backpack');
    await inventoryPage.header.openCart();

    await expect(cartPage.header.cartBadge).toHaveText('1');
    await expect(cartPage.itemNames).toHaveText([PRODUCTS['sauce-labs-backpack'].name]);
  });

  test('Should remove an item from the cart page and clear the badge', async ({ inventoryPage, cartPage }) => {
    await inventoryPage.addToCart('sauce-labs-backpack');
    await inventoryPage.header.openCart();
    await cartPage.removeItem('sauce-labs-backpack');

    await expect(cartPage.header.cartBadge).toBeHidden();
    await expect(cartPage.items).toHaveCount(0);
  });

  test('Should increment the badge for each item added', async ({ inventoryPage }) => {
    await inventoryPage.addToCart('sauce-labs-backpack');
    await expect(inventoryPage.header.cartBadge).toHaveText('1');

    await inventoryPage.addToCart('sauce-labs-bike-light');
    await expect(inventoryPage.header.cartBadge).toHaveText('2');
  });

  test('Should toggle the product button to "Remove" after adding it', async ({ inventoryPage }) => {
    await inventoryPage.addToCart('sauce-labs-backpack');

    await expect(inventoryPage.removeButton('sauce-labs-backpack')).toHaveText('Remove');
    await expect(inventoryPage.addToCartButton('sauce-labs-backpack')).toBeHidden();
  });

  test('Should remove an item from the inventory and restore "Add to cart"', async ({ inventoryPage }) => {
    await inventoryPage.addToCart('sauce-labs-backpack');
    await inventoryPage.removeFromCart('sauce-labs-backpack');

    await expect(inventoryPage.header.cartBadge).toBeHidden();
    await expect(inventoryPage.addToCartButton('sauce-labs-backpack')).toHaveText('Add to cart');
  });

  test('Should keep the cart after a page reload', async ({ page, inventoryPage, cartPage }) => {
    await inventoryPage.addToCart('sauce-labs-backpack', 'sauce-labs-onesie');
    // Reload only once both items are persisted, so the test proves storage, not a race with it.
    await expect.poll(() => inventoryPage.storedCartIds(), { message: 'cart persisted to localStorage' }).toHaveLength(2);
    await page.reload();

    await expect(inventoryPage.header.cartBadge).toHaveText('2');
    await inventoryPage.header.openCart();
    await expect(cartPage.itemNames).toHaveText([
      PRODUCTS['sauce-labs-backpack'].name,
      PRODUCTS['sauce-labs-onesie'].name,
    ]);
  });
});
