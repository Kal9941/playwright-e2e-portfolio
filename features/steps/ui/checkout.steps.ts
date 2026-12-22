import { buildCheckoutCustomer } from '../../../src/data/factories';
import { Given, Then, When, expect } from './fixtures';

Given('the user navigates to the checkout page', async ({ inventoryPage, cartPage }) => {
  await inventoryPage.header.openCart();
  await cartPage.checkout();
});

When('the user fills the checkout information with dynamic valid data', async ({ checkoutInfoPage }) => {
  // fill() waits for the header menu, which blurs the active field while it mounts (AGENTS.md §4.1).
  await checkoutInfoPage.fill(buildCheckoutCustomer());
});

When('the user finishes the checkout process', async ({ checkoutInfoPage, checkoutOverviewPage }) => {
  await checkoutInfoPage.continueButton.click();
  await checkoutOverviewPage.finish();
});

When('the user tries to continue without filling the information', async ({ checkoutInfoPage }) => {
  await checkoutInfoPage.submit({});
});

Then('a confirmation message {string} should be displayed', async ({ checkoutCompletePage }, message: string) => {
  await expect(checkoutCompletePage.completeHeader).toHaveText(message);
});

Then(
  'an error message containing {string} should be displayed on the checkout page',
  async ({ page, checkoutInfoPage }, message: string) => {
    await expect(checkoutInfoPage.errorMessage).toContainText(message);
    await expect(page).toHaveURL(/checkout-step-one\.html$/);
  },
);
