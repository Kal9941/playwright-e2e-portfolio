/**
 * npm run har:record — refreshes the SauceDemo HAR replayed by `network.spec.ts` (P1-09, `AGENTS.md` [R-MOCK]).
 *
 * Records a guest session (login page → login → inventory → add to cart) on Chromium with images
 * aborted, so the HAR holds only the document, the JS and the CSS bundles. Tooling, not a test: it uses
 * `getByTestId` on the site's `data-test` hooks directly instead of the Page Objects (Node cannot run their decorators).
 * Review the diff before committing.
 */
import { fileURLToPath } from 'node:url';
import { chromium, selectors } from '@playwright/test';
import { env } from '../src/config/env.ts';

const target = fileURLToPath(new URL('../src/mocks/saucedemo-session.har', import.meta.url));
const site = /^https:\/\/www\.saucedemo\.com\//;
const images = /\/assets\/[\w.-]+\.(jpg|png)$/;

selectors.setTestIdAttribute('data-test');
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ baseURL: env.BASE_URL });
  await context.routeFromHAR(target, { update: true, url: site, updateContent: 'embed', updateMode: 'minimal' });
  // Registered after the HAR route, so it runs first: images never reach the recording.
  await context.route(images, (route) => route.abort());
  const page = await context.newPage();
  await page.goto('/');
  await page.getByTestId('username').fill('standard_user');
  await page.getByTestId('password').fill(env.SAUCE_PASSWORD);
  await page.getByTestId('login-button').click();
  await page.getByTestId('inventory-item').first().waitFor();
  await page.getByTestId('add-to-cart-sauce-labs-backpack').click();
  await page.getByTestId('shopping-cart-badge').waitFor();
  await context.close(); // the HAR is written on close
  console.log('Recorded the SauceDemo session (no images) into src/mocks/saucedemo-session.har');
} finally {
  await browser.close();
}
