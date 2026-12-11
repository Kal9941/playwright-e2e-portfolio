import { buildCheckoutCustomer } from '../../../src/data/factories';
import { PRODUCTS, slugsByIdParity } from '../../../src/data/products';
import { expect, test } from '../../../src/fixtures/ui';

// Rules from the app source (saucelabs/sample-app-web, measured on the live site 2026-12-11).
const ERROR_USER = {
  type: 'known-defect',
  description: 'error_user: intentional SauceDemo errors reported to Backtrace (AGENTS.md §4.1, P1-01)',
};
const A_TO_Z = Object.values(PRODUCTS).map((product) => product.name).sort();
const ODD = slugsByIdParity('odd');
const EVEN = slugsByIdParity('even');

test.use({ persona: 'error' });

test.describe('error_user', { tag: '@known-defect', annotation: ERROR_USER }, () => {
  test.beforeEach(async ({ inventoryPage }) => {
    await inventoryPage.goto();
  });

  test('Should alert that sorting is broken and keep the order', async ({ inventoryPage }) => {
    const dialogs = await inventoryPage.sortByCollectingDialogs('za');

    expect(dialogs).toEqual(['Sorting is broken! This error has been reported to Backtrace.']);
    await expect(inventoryPage.itemNames).toHaveText(A_TO_Z);
  });

  test('Should throw when a product with an odd id is added to the cart', async ({ inventoryPage, pageErrors }) => {
    await inventoryPage.addToCart(...ODD);

    // Distinct messages: WebKit reports repeated identical throws once (Chromium: once per click).
    await expect.poll(() => [...new Set(pageErrors)]).toEqual(['Failed to add item to the cart.']);
    await expect(inventoryPage.header.cartBadge).toBeHidden();
  });

  test('Should throw when a product with an even id is removed from the inventory', async ({
    inventoryPage,
    pageErrors,
  }) => {
    await inventoryPage.addToCart(...EVEN);

    for (const slug of EVEN) await inventoryPage.removeFromCart(slug);

    await expect.poll(() => [...new Set(pageErrors)]).toEqual(['Failed to remove item from cart.']);
    await expect(inventoryPage.header.cartBadge).toHaveText(String(EVEN.length));
  });

  // The repository source renders an error fallback here; the live site renders nothing (measured 2026-12-11).
  test('Should open the product page without its description', async ({ inventoryPage, productPage }) => {
    await inventoryPage.openProduct('sauce-labs-backpack');

    await expect(productPage.name).toHaveText(PRODUCTS['sauce-labs-backpack'].name);
    await expect(productPage.price).toHaveText(`$${PRODUCTS['sauce-labs-backpack'].price}`);
    await expect(productPage.description).toHaveCount(0);
  });

  test('Should continue the checkout without a last name after the field throws', async ({
    inventoryPage,
    cartPage,
    checkoutInfoPage,
    checkoutOverviewPage,
    pageErrors,
  }) => {
    const { firstName, lastName, postalCode } = buildCheckoutCustomer();
    await inventoryPage.addToCart(EVEN[0]!);
    await inventoryPage.header.openCart();
    await cartPage.checkout();
    await checkoutInfoPage.fill({ firstName, postalCode });

    await checkoutInfoPage.fillOnce({ lastName });
    await checkoutInfoPage.continueButton.click();

    // The handler reads a property of `undefined`; each engine words the TypeError differently.
    await expect.poll(() => pageErrors.length).toBeGreaterThan(0);
    expect(pageErrors.every((message) => /undefined|totallyUndefined/.test(message))).toBe(true);
    await expect(checkoutOverviewPage.title).toHaveText('Checkout: Overview');
  });

  test('Should fail to finish the order', async ({
    inventoryPage,
    checkoutOverviewPage,
    checkoutCompletePage,
    pageErrors,
  }) => {
    await inventoryPage.addToCart(EVEN[0]!);
    await checkoutOverviewPage.goto();

    await checkoutOverviewPage.finish();

    // An intentional typo in the app: `ShoppingCart.cesetRart()` instead of `resetCart()`.
    await expect.poll(() => pageErrors).toContainEqual(expect.stringContaining('cesetRart is not a function'));
    await expect(checkoutOverviewPage.title).toHaveText('Checkout: Overview');
    await expect(checkoutCompletePage.completeHeader).toBeHidden();
  });
});
