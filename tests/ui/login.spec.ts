import { env } from '../../src/config/env';
import { USERS } from '../../src/data/users';
import { expect, test } from '../../src/fixtures/ui';

const INVALID_CREDENTIALS = 'Epic sadface: Username and password do not match any user in this service';

// Login specs must start logged out, so they opt out of the shared session.
test.use({ storageState: { cookies: [], origins: [] } });

test.describe('Authentication', () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.goto();
  });

  test(
    'Should log in with valid credentials and land on the inventory',
    { tag: '@smoke' },
    async ({ page, loginPage, inventoryPage }) => {
      await loginPage.login(USERS.standard, env.SAUCE_PASSWORD);

      await expect(page).toHaveURL(/\/inventory\.html$/);
      await expect(inventoryPage.title).toHaveText('Products');
    },
  );

  test('Should reject a locked out user', async ({ page, loginPage }) => {
    await loginPage.login(USERS.lockedOut, env.SAUCE_PASSWORD);

    await expect(loginPage.errorMessage).toHaveText('Epic sadface: Sorry, this user has been locked out.');
    await expect(page).not.toHaveURL(/inventory/);
  });

  test('Should reject invalid credentials', async ({ loginPage }) => {
    await loginPage.login('invalid_user', 'invalid_password');

    await expect(loginPage.errorMessage).toHaveText(INVALID_CREDENTIALS);
  });

  test('Should require the username when both fields are empty', async ({ loginPage }) => {
    await loginPage.login();

    await expect(loginPage.errorMessage).toHaveText('Epic sadface: Username is required');
  });

  test('Should require the password when only the username is provided', async ({ loginPage }) => {
    await loginPage.login(USERS.standard);

    await expect(loginPage.errorMessage).toHaveText('Epic sadface: Password is required');
  });

  test('Should require the username when only the password is provided', async ({ loginPage }) => {
    await loginPage.login(undefined, env.SAUCE_PASSWORD);

    await expect(loginPage.errorMessage).toHaveText('Epic sadface: Username is required');
  });

  test('Should block direct access to the inventory without a session', async ({ page, loginPage }) => {
    await page.goto('/inventory.html');

    await expect(loginPage.errorMessage).toHaveText(
      "Epic sadface: You can only access '/inventory.html' when you are logged in.",
    );
    await expect(loginPage.loginButton).toBeVisible();
  });
});

test.describe('Authentication security', { tag: '@security' }, () => {
  const payloads = [
    { name: 'special characters', value: '!@#$%^&*()_+-=[]{}|;:,.<>?' },
    { name: 'SQL injection', value: "' OR '1'='1" },
    { name: 'XSS script tag', value: "<script>alert('XSS')</script>" },
    { name: 'oversized input (1,000 chars)', value: 'a'.repeat(1_000) },
    { name: 'whitespace only', value: '     ' },
  ];

  test.beforeEach(async ({ loginPage }) => {
    await loginPage.goto();
  });

  for (const { name, value } of payloads) {
    test(`Should reject ${name} without executing or leaking it`, async ({ page, loginPage }) => {
      // Any JavaScript dialog means injected script ran: that must fail the test.
      const dialogs: string[] = [];
      page.on('dialog', async (dialog) => {
        dialogs.push(dialog.message());
        await dialog.dismiss();
      });

      await loginPage.login(value, value);

      await expect(loginPage.errorMessage).toHaveText(INVALID_CREDENTIALS);
      await expect(page).not.toHaveURL(/inventory/);
      expect(dialogs, 'no JavaScript dialog may open').toEqual([]);
    });
  }
});
