import { buildCheckoutCustomer } from '../../src/data/factories';
import { PRODUCTS, TAX_RATE, type ProductSlug } from '../../src/data/products';
import { expect, test } from '../../src/fixtures/ui';
import { toCents } from '../../src/support/money';

const CART: ProductSlug[] = ['sauce-labs-backpack', 'sauce-labs-bike-light'];

// Every test fills step one right after arriving, where WebKit can clear the first field.
const FIRST_FIELD_CLEAR = {
  type: 'known-defect',
  description: 'WebKit first-field clear on checkout step one (AGENTS.md §4.1), handled in CheckoutInfoPage.fill()',
};

test.describe('Checkout', { tag: '@known-defect', annotation: FIRST_FIELD_CLEAR }, () => {
  test.beforeEach(async ({ inventoryPage, cartPage }) => {
    await inventoryPage.goto();
    await inventoryPage.addToCart(...CART);
    await inventoryPage.header.openCart();
    await cartPage.checkout();
  });

  test('Should complete a purchase from cart to order confirmation', { tag: '@smoke' }, async ({
    checkoutInfoPage,
    checkoutOverviewPage,
    checkoutCompletePage,
  }) => {
    await checkoutInfoPage.submit(buildCheckoutCustomer());
    await checkoutOverviewPage.finish();

    await expect(checkoutCompletePage.completeHeader).toHaveText('Thank you for your order!');
    await expect(checkoutCompletePage.header.cartBadge).toBeHidden();
  });

  test('Should calculate item total, 8% tax and grand total correctly', async ({
    checkoutInfoPage,
    checkoutOverviewPage,
  }) => {
    await checkoutInfoPage.submit(buildCheckoutCustomer());

    // Independent oracle: expected values come from the catalog, not from the screen.
    const expectedItemTotal = CART.reduce((sum, slug) => sum + toCents(PRODUCTS[slug].price), 0);
    const expectedTax = Math.round(expectedItemTotal * TAX_RATE);

    await expect(checkoutOverviewPage.itemNames).toHaveText(CART.map((slug) => PRODUCTS[slug].name));
    // Soft: one run reports every wrong total, not only the first.
    await expect.soft(checkoutOverviewPage.itemTotalLabel).toShowAmount(expectedItemTotal);
    await expect.soft(checkoutOverviewPage.taxLabel).toShowAmount(expectedTax);
    await expect.soft(checkoutOverviewPage.totalLabel).toShowAmount(expectedItemTotal + expectedTax);
  });

  const requiredFields = [
    { field: 'firstName', message: 'Error: First Name is required' },
    { field: 'lastName', message: 'Error: Last Name is required' },
    { field: 'postalCode', message: 'Error: Postal Code is required' },
  ] as const;

  for (const { field, message } of requiredFields) {
    test(`Should require ${field} before continuing`, async ({ page, checkoutInfoPage }) => {
      const { [field]: _omitted, ...customer } = buildCheckoutCustomer();

      await checkoutInfoPage.submit(customer);

      await expect(checkoutInfoPage.errorMessage).toHaveText(message);
      await expect(page).toHaveURL(/checkout-step-one\.html$/);
    });
  }
});
