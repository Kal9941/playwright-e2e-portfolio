import { PRODUCTS } from '../../src/data/products';
import { expect, test } from '../../src/fixtures/ui';

// Context emulation with one real assertion each (P1-08, measured on the live site 2026-12-11).
// `locale`, `colorScheme` and `reducedMotion` are left out: SauceDemo does not react to them.

// The footer prints `new Date().getFullYear()` in the browser's time zone. At this instant the year
// differs on each side of the date line, so the assertion proves the emulated zone is applied.
const NEW_YEAR_EVE_NOON_UTC = new Date('2026-12-31T12:00:00Z');
const yearIn = (timeZone: string) =>
  new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric' }).format(NEW_YEAR_EVE_NOON_UTC);

for (const timezoneId of ['Pacific/Kiritimati', 'Pacific/Pago_Pago']) {
  test.describe(`Time zone ${timezoneId}`, () => {
    test.use({ timezoneId });

    test('Should print the copyright year of the browser time zone', async ({ page, inventoryPage }) => {
      await page.clock.setFixedTime(NEW_YEAR_EVE_NOON_UTC);

      await inventoryPage.goto();

      await expect(inventoryPage.footer).toContainText(`© ${yearIn(timezoneId)} Sauce Labs`);
    });
  });
}

test.describe('Offline', () => {
  test.beforeEach(async ({ inventoryPage }) => {
    await inventoryPage.goto();
  });

  test('Should keep the cart and in-app navigation working offline', async ({ context, inventoryPage, cartPage }) => {
    await context.setOffline(true);
    expect(await inventoryPage.isOnline()).toBe(false);

    await inventoryPage.addToCart('sauce-labs-backpack');
    await inventoryPage.header.openCart();

    await expect(cartPage.itemNames).toHaveText([PRODUCTS['sauce-labs-backpack'].name]);
  });

  // Only a full page load is asserted: `reload` differs per engine (Chromium rejects and blanks the page,
  // WebKit rejects and keeps it, Firefox resolves with a 404 and keeps it; measured 2026-12-11).
  test('Should fail a full page load offline and recover online', async ({ browserName, context, inventoryPage, cartPage }) => {
    await inventoryPage.addToCart('sauce-labs-backpack');
    await context.setOffline(true);

    await expect(cartPage.goto()).rejects.toThrow();
    // Firefox and Chromium replace the page with their own error page 20-75 ms after `goto` rejects (measured
    // 2026-12-22); on Firefox that late navigation interrupts the next `goto`. WebKit keeps the current page.
    if (browserName !== 'webkit') await expect(inventoryPage.title).toBeHidden();

    await context.setOffline(false);
    await cartPage.goto();
    await expect(cartPage.itemNames).toHaveText([PRODUCTS['sauce-labs-backpack'].name]);
  });
});
