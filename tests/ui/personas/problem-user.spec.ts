import { buildCheckoutCustomer } from '../../../src/data/factories';
import { PRODUCTS, slugsByIdParity, TAX_RATE, type ProductSlug } from '../../../src/data/products';
import { expect, test } from '../../../src/fixtures/ui';
import { toCents } from '../../../src/support/money';

// Rules from the app source (saucelabs/sample-app-web, measured on the live site 2026-12-11).
const PROBLEM_USER = {
  type: 'known-defect',
  description: 'problem_user: intentional SauceDemo defects (AGENTS.md §4.1, P1-01)',
};
const A_TO_Z = Object.values(PRODUCTS).map((product) => product.name).sort();
const ODD = slugsByIdParity('odd');
const EVEN = slugsByIdParity('even');

test.use({ persona: 'problem' });

test.describe('problem_user', { tag: '@known-defect', annotation: PROBLEM_USER }, () => {
  test.beforeEach(async ({ inventoryPage }) => {
    await inventoryPage.goto();
  });

  test('Should show the placeholder image for every product', async ({ inventoryPage }) => {
    expect(await inventoryPage.getImageFiles()).toEqual(Array(A_TO_Z.length).fill('sl-404.jpg'));
  });

  test('Should keep the A to Z order whatever sort is chosen', async ({ inventoryPage }) => {
    for (const option of ['za', 'lohi', 'hilo'] as const) {
      expect(await inventoryPage.sortByCollectingDialogs(option)).toEqual([]);

      await expect(inventoryPage.itemNames).toHaveText(A_TO_Z);
    }
  });

  test('Should not add the products with an odd id to the cart', async ({ inventoryPage }) => {
    await inventoryPage.addToCart(...ODD);

    await expect(inventoryPage.header.cartBadge).toBeHidden();
    for (const slug of ODD) await expect(inventoryPage.addToCartButton(slug)).toBeVisible();
  });

  test('Should not remove the products with an even id from the inventory', async ({ inventoryPage }) => {
    await inventoryPage.addToCart(...EVEN);

    for (const slug of EVEN) await inventoryPage.removeFromCart(slug);

    await expect(inventoryPage.header.cartBadge).toHaveText(String(EVEN.length));
    for (const slug of EVEN) await expect(inventoryPage.removeButton(slug)).toBeVisible();
  });

  test('Should open the next product when a product link is clicked', async ({ inventoryPage, productPage }) => {
    const clicked: ProductSlug = 'sauce-labs-backpack';
    const next = Object.values(PRODUCTS).find((product) => product.id === PRODUCTS[clicked].id + 1)!;

    await inventoryPage.openProduct(clicked);

    await expect(productPage.name).toHaveText(next.name);
    await expect(productPage.name).not.toHaveText(PRODUCTS[clicked].name);
  });

  test('Should point the About link to the Sauce Labs 404 page', async ({ inventoryPage }) => {
    await inventoryPage.header.openMenu();

    await expect(inventoryPage.header.aboutLink).toHaveAttribute('href', 'https://saucelabs.com/error/404');
  });

  test('Should write the last name into the first name field and block the checkout', async ({
    inventoryPage,
    cartPage,
    checkoutInfoPage,
  }) => {
    const customer = buildCheckoutCustomer();
    await inventoryPage.addToCart(EVEN[0]!);
    await inventoryPage.header.openCart();
    await cartPage.checkout();

    await checkoutInfoPage.fillOnce(customer);
    await checkoutInfoPage.continueButton.click();

    await expect(checkoutInfoPage.firstNameInput).toHaveValue(customer.lastName);
    await expect(checkoutInfoPage.lastNameInput).toHaveValue('');
    await expect(checkoutInfoPage.errorMessage).toHaveText('Error: Last Name is required');
  });

  test('Should double the item total on the order overview', async ({ inventoryPage, checkoutOverviewPage }) => {
    // The UI cannot get past step one (last name defect), so the overview is opened directly.
    const cart = EVEN.slice(0, 2);
    await inventoryPage.addToCart(...cart);

    await checkoutOverviewPage.goto();

    const doubled = 2 * cart.reduce((sum, slug) => sum + toCents(PRODUCTS[slug].price), 0);
    const tax = Math.round(doubled * TAX_RATE);
    await expect.soft(checkoutOverviewPage.itemTotalLabel).toShowAmount(doubled);
    await expect.soft(checkoutOverviewPage.taxLabel).toShowAmount(tax);
    await expect.soft(checkoutOverviewPage.totalLabel).toShowAmount(doubled + tax);
  });

  test('Should keep the cart after the order is finished', async ({
    inventoryPage,
    checkoutOverviewPage,
    checkoutCompletePage,
  }) => {
    await inventoryPage.addToCart(EVEN[0]!);
    await checkoutOverviewPage.goto();

    await checkoutOverviewPage.finish();

    await expect(checkoutCompletePage.completeHeader).toHaveText('Thank you for your order!');
    await expect(checkoutCompletePage.header.cartBadge).toHaveText('1');
    expect(await checkoutCompletePage.storedCartIds()).toEqual([PRODUCTS[EVEN[0]!].id]);
  });
});
