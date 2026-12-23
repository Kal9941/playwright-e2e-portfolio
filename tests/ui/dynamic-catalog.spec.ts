import { PRODUCTS } from '../../src/data/products';
import { expect, test } from '../../src/fixtures/ui';
import { toCents } from '../../src/support/money';

// Characterization: SauceDemo has no written requirement for this area, so the numbers below are the ones
// measured on the live site (2026-12-23), the same on Chromium, Firefox and WebKit.
const SPINNER_MIN_MS = 500;
const SPINNER_MAX_MS = 3_000;
const SLIDE_MS = 2_000;
/** The list starts with 6 cards and grows by 6 while its end is on screen: 12 at the 1280 × 720 of the desktop projects. */
const FIRST_BATCH = 12;
const NEXT_BATCH = 6;

/** The three pages list the products by SauceDemo id. */
const BY_ID = Object.values(PRODUCTS).sort((a, b) => a.id - b.id);

test.describe('Dynamic catalog', () => {
  test.describe('with the clock stopped', () => {
    // The pages run on timers: time only passes when the test says so.
    test.beforeEach(async ({ page }) => {
      await page.clock.install({ time: new Date('2026-12-23T12:00:00Z') });
      // Later than the start on purpose: the installed clock runs until it is stopped, and it cannot go back.
      await page.clock.pauseAt(new Date('2026-12-23T13:00:00Z'));
    });

    test('Should replace the spinner with the products after the random delay', async ({ page, catalogSpinnerPage }) => {
      const { spinner, grid } = catalogSpinnerPage;
      await catalogSpinnerPage.goto();

      await expect(spinner).toBeVisible();
      await page.clock.runFor(SPINNER_MIN_MS - 1);
      await expect(spinner).toBeVisible();
      await expect(grid).toBeHidden();
      await page.clock.runFor(SPINNER_MAX_MS - SPINNER_MIN_MS + 1);

      await expect(spinner).toBeHidden();
      for (const { id, name, price } of BY_ID) {
        await expect(catalogSpinnerPage.product(id).name).toHaveText(name);
        await expect(catalogSpinnerPage.product(id).price).toShowAmount(toCents(price));
      }
    });

    test('Should show the next product every 2 seconds and start over after the last', async ({ page, catalogSliderPage }) => {
      const { current } = catalogSliderPage;
      await catalogSliderPage.goto();
      await expect(current.name).toHaveText(BY_ID[0]!.name);

      for (const { name, price } of [...BY_ID.slice(1), BY_ID[0]!]) {
        const before = await current.name.innerText();
        await page.clock.runFor(SLIDE_MS - 1);
        await expect(current.name).toHaveText(before);
        await page.clock.runFor(1);

        await expect(current.name).toHaveText(name);
        await expect(current.price).toShowAmount(toCents(price));
      }
    });

    test('Should show the product of the clicked dot and mark it as current', async ({ catalogSliderPage }) => {
      const { name, price } = PRODUCTS['sauce-labs-backpack'];
      await catalogSliderPage.goto();
      await expect(catalogSliderPage.dots).toHaveCount(BY_ID.length);
      await expect(catalogSliderPage.dot(BY_ID[0]!.name)).toHaveAttribute('aria-current', 'true');

      await catalogSliderPage.show(name);

      await expect(catalogSliderPage.current.name).toHaveText(name);
      await expect(catalogSliderPage.current.price).toShowAmount(toCents(price));
      await expect(catalogSliderPage.dot(name)).toHaveAttribute('aria-current', 'true');
      await expect(catalogSliderPage.dot(BY_ID[0]!.name)).toHaveAttribute('aria-current', 'false');
    });
  });

  test('Should add a batch of cards each time the end of the list is reached', async ({ catalogLazyLoadPage }) => {
    await catalogLazyLoadPage.goto();
    await expect(catalogLazyLoadPage.cards).toHaveCount(FIRST_BATCH);

    for (const batch of [1, 2, 3]) {
      await catalogLazyLoadPage.scrollToEnd();

      await expect(catalogLazyLoadPage.cards).toHaveCount(FIRST_BATCH + batch * NEXT_BATCH);
    }
  });

  test('Should load a card only when it is scrolled into view', async ({ catalogLazyLoadPage }) => {
    const last = catalogLazyLoadPage.item(FIRST_BATCH - 1);
    await catalogLazyLoadPage.goto();
    await expect(catalogLazyLoadPage.item(0).name).toHaveText(BY_ID[0]!.name);
    await expect(last.placeholder).toHaveText('Loading…');
    await expect(last.name).toBeHidden();

    await catalogLazyLoadPage.scrollToItem(FIRST_BATCH - 1);

    await expect(last.placeholder).toBeHidden();
    // Clothes come once per size (`<product> (XL)`), at the price of the product.
    const shown = await last.name.innerText();
    const product = BY_ID.find(({ name }) => shown === name || shown.startsWith(`${name} (`));
    expect(product, `"${shown}" is a catalog product`).toBeDefined();
    await expect(last.price).toShowAmount(toCents(product!.price));
  });
});
