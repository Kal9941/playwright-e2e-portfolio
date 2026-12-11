import { env } from '../../src/config/env';
import { USERS } from '../../src/data/users';
import { expect, test as setup } from '../../src/fixtures/ui';
import { authStateFile } from '../../src/support/session';

/**
 * Logs in once through the real UI and stores the session (cookie + localStorage).
 * UI projects start from this state, so cart/checkout specs skip the login screen
 * while the login flow itself stays fully covered by tests/ui/login.spec.ts.
 */
setup('authenticate as standard_user', async ({ page, loginPage, inventoryPage }) => {
  await loginPage.goto();
  await loginPage.login(USERS.standard, env.SAUCE_PASSWORD);

  await expect(page).toHaveURL(/\/inventory\.html$/);
  await expect(inventoryPage.title).toHaveText('Products');

  await page.context().storageState({ path: authStateFile() });
});
