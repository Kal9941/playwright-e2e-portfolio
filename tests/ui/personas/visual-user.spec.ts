import { buildCheckoutCustomer } from '../../../src/data/factories';
import { PRODUCTS, type ProductSlug } from '../../../src/data/products';
import { expect, test } from '../../../src/fixtures/ui';
import { InventoryPage } from '../../../src/pages/InventoryPage';
import { toCents } from '../../../src/support/money';
import { pinWebFonts } from '../../../src/support/webFonts';

// Source rules (saucelabs/sample-app-web), positions measured on the live site 2026-12-11. Each
// layout rule holds for standard_user and is broken here: compared within the page, no second login.
const VISUAL_USER = {
  type: 'known-defect',
  description: 'visual_user: intentional SauceDemo layout and price drift (AGENTS.md §4.1, P1-01)',
};
const A_TO_Z = (Object.keys(PRODUCTS) as ProductSlug[]).sort((a, b) => PRODUCTS[a].name.localeCompare(PRODUCTS[b].name));
const LINUX_ONLY = 'Screenshot baselines are Linux-only (CI update_snapshots mode)';

test.use({ persona: 'visual' });

test.describe('visual_user', { tag: '@known-defect', annotation: VISUAL_USER }, () => {
  test.beforeEach(async ({ inventoryPage }) => {
    await inventoryPage.goto();
  });

  test('Should charge catalog prices whatever prices are displayed', async ({
    inventoryPage,
    cartPage,
    checkoutInfoPage,
    checkoutOverviewPage,
  }) => {
    const cart: ProductSlug[] = ['sauce-labs-backpack', 'sauce-labs-onesie'];
    const catalog = A_TO_Z.map((slug) => toCents(PRODUCTS[slug].price));
    expect((await inventoryPage.getPrices()).map(toCents)).not.toEqual(catalog);

    await inventoryPage.addToCart(...cart);
    await inventoryPage.header.openCart();
    await cartPage.checkout();
    await checkoutInfoPage.submit(buildCheckoutCustomer());

    await expect(checkoutOverviewPage.itemTotalLabel).toShowAmount(
      cart.reduce((sum, slug) => sum + toCents(PRODUCTS[slug].price), 0),
    );
  });

  test('Should move the cart icon out of the header row and tilt the menu icon', async ({ inventoryPage }) => {
    const { header } = inventoryPage;

    const menu = (await header.menuButton.boundingBox())!;
    const cart = (await header.cartLink.boundingBox())!;

    // standard_user: both centered on the same row (measured 30 px vs 30 px); here 60 px vs 30 px.
    expect(Math.abs(cart.y + cart.height / 2 - (menu.y + menu.height / 2))).toBeGreaterThan(10);
    await expect(header.menuIcon).toHaveCSS('transform', /^matrix/);
  });

  test('Should push the last Add to cart button out of its column', async ({ inventoryPage }) => {
    const fourth = (await inventoryPage.addToCartButton(A_TO_Z[3]!).boundingBox())!;
    const sixth = (await inventoryPage.addToCartButton(A_TO_Z[5]!).boundingBox())!;

    // Same grid column as the 4th button for standard_user (x 975 = 975).
    expect(Math.abs(sixth.x - fourth.x)).toBeGreaterThan(10);
  });

  test('Should move the Checkout button out of the cart footer', async ({ inventoryPage, cartPage }) => {
    await inventoryPage.addToCart('sauce-labs-onesie');
    await inventoryPage.header.openCart();

    const checkout = (await cartPage.checkoutButton.boundingBox())!;
    const continueShopping = (await cartPage.continueShoppingButton.boundingBox())!;

    // Same footer row as Continue shopping for standard_user (y 412 = 412).
    expect(Math.abs(checkout.y - continueShopping.y)).toBeGreaterThan(10);
  });

  test('Should show the placeholder image only for the first product', async ({ inventoryPage }) => {
    const [first, ...others] = await inventoryPage.getImageFiles();

    expect(first).toBe('sl-404.jpg');
    expect(others).toHaveLength(A_TO_Z.length - 1);
    expect(others).not.toContain('sl-404.jpg');
  });

  test('Should keep the drifted inventory layout', { tag: '@visual' }, async ({ page, inventoryPage }) => {
    test.skip(process.platform !== 'linux', LINUX_ONLY);
    // The beforeEach navigation got the live fonts: load the page again with the recorded ones.
    await pinWebFonts(page);
    await inventoryPage.goto();

    // Prices are random on every render (and so is their width): hidden, the layout drift is what the baseline holds.
    await expect(page).toHaveScreenshot('visual-user-inventory.png', {
      fullPage: true,
      mask: [inventoryPage.footer],
      stylePath: InventoryPage.HIDE_PRICES_STYLE_PATH,
    });
  });
});
