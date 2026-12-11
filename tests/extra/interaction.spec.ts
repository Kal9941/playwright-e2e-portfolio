import { expect, test } from '../../src/fixtures/extra';

// v3 P1-10: pointer state, HTTP auth, emulated position and an interrupting modal.
test.describe('Interaction', () => {
  test('Should reveal an avatar caption on hover', async ({ hoversPage }) => {
    await hoversPage.goto();
    await expect(hoversPage.caption(0)).toBeHidden();

    await hoversPage.avatars.first().hover();

    await expect(hoversPage.caption(0)).toBeVisible();
  });

  test.describe('with HTTP credentials', () => {
    // Public demo credentials, printed on the site's own home page.
    test.use({ httpCredentials: { username: 'admin', password: 'admin' } });

    test('Should pass HTTP Basic auth', async ({ basicAuthPage }) => {
      await basicAuthPage.goto();

      await expect(basicAuthPage.message).toBeVisible();
    });
  });

  test.describe('with an emulated position', () => {
    test.use({ geolocation: { latitude: -23.5505, longitude: -46.6333 }, permissions: ['geolocation'] });

    test('Should report the emulated geolocation', async ({ geolocationPage }) => {
      await geolocationPage.goto();
      await geolocationPage.locate();

      await expect(geolocationPage.latitude).toHaveText('-23.5505');
      await expect(geolocationPage.longitude).toHaveText('-46.6333');
    });
  });

  test('Should close an entry ad through a locator handler before acting', async ({ entryAdPage }) => {
    const handler = await entryAdPage.closeAdWhenItAppears();
    await entryAdPage.goto();
    await entryAdPage.waitForAd();

    // Any action now finds the ad in the way: the handler closes it first, then the click happens.
    await entryAdPage.heading.click();

    expect(handler.calls).toBe(1);
    await expect(entryAdPage.modal).toBeHidden();
  });
});
