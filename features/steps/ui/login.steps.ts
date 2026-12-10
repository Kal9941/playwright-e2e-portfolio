import { env } from '../../../src/config/env';
import { USERS } from '../../../src/data/users';
import { Given, Then, When, expect } from './fixtures';

const INVALID_CREDENTIALS = 'Epic sadface: Username and password do not match any user in this service';

// Runs in the `bdd-chromium-guest` project (no storageState), so every scenario starts logged out.
Given('the user navigates to the login page', async ({ loginPage, dialogs }) => {
  // Requesting `dialogs` here starts listening before any payload is typed.
  void dialogs;
  await loginPage.goto();
});

When('the user enters valid credentials', async ({ loginPage }) => {
  await loginPage.login(USERS.standard, env.SAUCE_PASSWORD);
});

When('the user enters invalid credentials {string} and {string}', async ({ loginPage }, user: string, pass: string) => {
  await loginPage.login(user, pass);
});

When('the user clicks the login button without entering credentials', async ({ loginPage }) => {
  await loginPage.login();
});

When('the user enters only a valid username', async ({ loginPage }) => {
  await loginPage.login(USERS.standard);
});

When('the user enters only a valid password', async ({ loginPage }) => {
  await loginPage.login(undefined, env.SAUCE_PASSWORD);
});

// The payload goes into both fields, as in the v1 security specs.
When(/^the user enters (?:special characters|SQL injection|XSS|blank space) payload "(.*)"$/, async ({ loginPage }, payload: string) => {
  await loginPage.login(payload, payload);
});

When('the user enters an excessively long string payload of {int} characters', async ({ loginPage }, length: number) => {
  const payload = 'a'.repeat(length);
  await loginPage.login(payload, payload);
});

Then('the user should be redirected to the inventory page', async ({ page, inventoryPage }) => {
  await expect(page).toHaveURL(/\/inventory\.html$/);
  await expect(inventoryPage.title).toHaveText('Products');
});

Then('an error message containing {string} should be displayed', async ({ loginPage }, message: string) => {
  await expect(loginPage.errorMessage).toContainText(message);
});

Then('the login should be rejected without executing or leaking the payload', async ({ page, loginPage, dialogs }) => {
  await expect(loginPage.errorMessage).toHaveText(INVALID_CREDENTIALS);
  await expect(page).not.toHaveURL(/inventory/);
  // Any JavaScript dialog means injected script ran.
  expect(dialogs, 'no JavaScript dialog may open').toEqual([]);
});
