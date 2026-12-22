import { readFile } from 'node:fs/promises';
import { buildCheckoutCustomer } from '../../src/data/factories';
import { PRODUCTS, TAX_RATE, type ProductSlug } from '../../src/data/products';
import { expect, test } from '../../src/fixtures/ui';
import { toCents } from '../../src/support/money';

const CART: ProductSlug[] = ['sauce-labs-backpack', 'sauce-labs-bike-light'];

// Every test fills step one right after arriving, while the header menu can still blur the first field.
const MENU_BLUR = {
  type: 'known-defect',
  description: 'The header menu blurs the active field while it mounts, so the first field loses its text on WebKit and Firefox (AGENTS.md §4.1); handled in CheckoutInfoPage.fillOnce()',
};

test.describe('Checkout', { tag: '@known-defect', annotation: MENU_BLUR }, () => {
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

  test.describe('receipt', () => {
    // 14 h ahead of UTC: the file name must still carry the UTC time of the click (measured 2026-12-11).
    test.use({ timezoneId: 'Pacific/Kiritimati' });

    test('Should download the order receipt as a PDF named after the UTC time of the click', async ({
      page,
      checkoutInfoPage,
      checkoutOverviewPage,
      checkoutCompletePage,
    }) => {
      await page.clock.setFixedTime(new Date('2026-12-31T12:00:00Z'));
      await checkoutInfoPage.submit(buildCheckoutCustomer());
      await checkoutOverviewPage.finish();

      const receipt = await checkoutCompletePage.downloadReceipt();

      expect(receipt.suggestedFilename()).toBe('swag-labs-order-2026-12-31_12-00-00.pdf');
      const pdf = await readFile(await receipt.path());
      expect(pdf.subarray(0, 5).toString('latin1')).toBe('%PDF-');
      expect(pdf.length).toBeGreaterThan(1_000);
    });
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
