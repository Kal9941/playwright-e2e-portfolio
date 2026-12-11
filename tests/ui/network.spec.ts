import { env } from '../../src/config/env';
import { PRODUCTS } from '../../src/data/products';
import { USERS } from '../../src/data/users';
import { expect, test } from '../../src/fixtures/ui';
import { InventoryPage } from '../../src/pages/InventoryPage';
import { SAUCE_ASSETS, SAUCE_HAR_FILE } from '../../src/support/sauceAssets';

// Network control on SauceDemo (P1-09). The site has no API: it loads a document, one JS and one CSS bundle,
// images and fonts (measured 2026-12-11), so routes act on those. Same results on the three engines.
const CATALOG_SIZE = Object.keys(PRODUCTS).length;
const ALL_LOADED = { loaded: CATALOG_SIZE, broken: 0 };
const ALL_BROKEN = { loaded: 0, broken: CATALOG_SIZE };

test.describe('Network control', () => {
  test(
    'Should answer a deep link with 404 and still render the page',
    {
      tag: '@known-defect',
      annotation: {
        type: 'known-defect',
        description: 'SauceDemo serves /inventory.html and /cart.html with a 404 status; the SPA renders anyway',
      },
    },
    async ({ page, inventoryPage, cartPage }) => {
      for (const target of [inventoryPage, cartPage]) {
        const document = page.waitForResponse((response) => response.request().isNavigationRequest());

        await target.goto();

        expect((await document).status()).toBe(404);
        await expect(target.title).toBeVisible();
      }
    },
  );

  test('Should keep the catalog and the cart working without product images', async ({ page, inventoryPage }) => {
    await page.route(SAUCE_ASSETS.images, (route) => route.abort());

    await inventoryPage.goto();

    await expect.poll(() => inventoryPage.imageLoadState()).toEqual(ALL_BROKEN);
    await inventoryPage.addToCart('sauce-labs-backpack');
    await expect(inventoryPage.header.cartBadge).toHaveText('1');
  });

  test('Should render nothing without the application bundle', async ({ page, inventoryPage }) => {
    await page.route(SAUCE_ASSETS.appBundle, (route) => route.abort());
    const bundleFailed = page.waitForEvent('requestfailed', (request) => SAUCE_ASSETS.appBundle.test(request.url()));

    await inventoryPage.goto();
    await bundleFailed;

    await expect(inventoryPage.items).toHaveCount(0);
    await expect(inventoryPage.header.cartLink).toHaveCount(0);
  });

  test('Should limit page.route to its page and extend context.route to new pages', async ({
    page,
    context,
    inventoryPage,
  }) => {
    await page.route(SAUCE_ASSETS.images, (route) => route.abort());
    const sibling = new InventoryPage(await context.newPage());

    await inventoryPage.goto();
    await sibling.goto();

    await expect.poll(() => inventoryPage.imageLoadState()).toEqual(ALL_BROKEN);
    await expect.poll(() => sibling.imageLoadState()).toEqual(ALL_LOADED);

    await context.route(SAUCE_ASSETS.images, (route) => route.abort());
    const later = new InventoryPage(await context.newPage());
    await later.goto();

    await expect.poll(() => later.imageLoadState()).toEqual(ALL_BROKEN);
  });
});

test.describe('HAR replay', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('Should replay login, catalog and cart from a recorded HAR without reaching the site', async ({
    context,
    loginPage,
    inventoryPage,
  }) => {
    // Routes run last-registered first: HAR → images and browser metadata → tripwire. Anything reaching
    // the tripwire was neither in the HAR nor deliberately blocked, so it would have gone to the live site.
    const reachedSite: string[] = [];
    await context.route(SAUCE_ASSETS.site, (route) => {
      reachedSite.push(route.request().url());
      return route.abort();
    });
    await context.route(SAUCE_ASSETS.images, (route) => route.abort());
    await context.route(SAUCE_ASSETS.browserMetadata, (route) => route.abort());
    await context.routeFromHAR(SAUCE_HAR_FILE, { url: SAUCE_ASSETS.site, notFound: 'fallback' });

    await loginPage.goto();
    await loginPage.login(USERS.standard, env.SAUCE_PASSWORD);
    await inventoryPage.addToCart('sauce-labs-backpack');

    await expect(inventoryPage.items).toHaveCount(CATALOG_SIZE);
    await expect(inventoryPage.header.cartBadge).toHaveText('1');
    expect(reachedSite).toEqual([]);
  });
});
