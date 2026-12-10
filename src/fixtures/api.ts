import { test as base } from '@playwright/test';
import { UsersApi } from '../api/UsersApi';
import { recordFailure } from '../support/failureArtifacts';

interface ApiFixtures {
  usersApi: UsersApi;
  /** Auto fixture: classifies and records every API failure. It does not depend on `page`, so no browser starts. */
  failureDiagnostics: void;
}

/** API test entry point: Service Objects over Playwright's `request` context. */
export const test = base.extend<ApiFixtures>({
  usersApi: async ({ request }, use) => {
    await use(new UsersApi(request));
  },

  failureDiagnostics: [
    async ({}, use, testInfo) => {
      await use();
      await recordFailure(testInfo);
    },
    { auto: true },
  ],
});

export { expect } from '@playwright/test';
