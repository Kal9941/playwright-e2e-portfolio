import { productSlugByAlias } from '../../../src/data/products';
import { Given, Then, When, expect } from './fixtures';

// Thin steps: every action and locator lives in the Page Objects ([R-POM]).
// The header (cart link and badge) is the same on every page, so steps reach it through inventoryPage.

Given('the user is logged in and on the inventory page', async ({ inventoryPage }) => {
  // The session comes from the `setup` project's storageState, as in the v1 specs.
  await inventoryPage.goto();
});

When(/^the user adds the (.+) to the cart$/, async ({ inventoryPage }, alias: string) => {
  await inventoryPage.addToCart(productSlugByAlias(alias));
});

When('the user opens the cart', async ({ inventoryPage }) => {
  await inventoryPage.header.openCart();
});

When(/^the user removes the (.+) from the cart page$/, async ({ cartPage }, alias: string) => {
  await cartPage.removeItem(productSlugByAlias(alias));
});

When(/^the user removes the (.+) from the inventory page$/, async ({ inventoryPage }, alias: string) => {
  await inventoryPage.removeFromCart(productSlugByAlias(alias));
});

Then('the cart badge should display {string}', async ({ inventoryPage }, count: string) => {
  await expect(inventoryPage.header.cartBadge).toHaveText(count);
});

Then('the cart badge should not exist', async ({ inventoryPage }) => {
  await expect(inventoryPage.header.cartBadge).toBeHidden();
});

Then('the {string} should be visible in the cart', async ({ cartPage }, name: string) => {
  // Exact list, not a bare visibility check: proves it is the only item ([R-AFP]).
  await expect(cartPage.itemNames).toHaveText([name]);
});

Then('the item should be removed from the cart list', async ({ cartPage }) => {
  await expect(cartPage.items).toHaveCount(0);
});

// Each state is asserted on both buttons: the expected one shows the label, the other one is gone.
Then(/^the button for the (.+) should change to "Remove"$/, async ({ inventoryPage }, alias: string) => {
  const slug = productSlugByAlias(alias);
  await expect(inventoryPage.removeButton(slug)).toHaveText('Remove');
  await expect(inventoryPage.addToCartButton(slug)).toBeHidden();
});

Then(/^the button for the (.+) should change back to "Add to cart"$/, async ({ inventoryPage }, alias: string) => {
  const slug = productSlugByAlias(alias);
  await expect(inventoryPage.addToCartButton(slug)).toHaveText('Add to cart');
  await expect(inventoryPage.removeButton(slug)).toBeHidden();
});
