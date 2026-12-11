import { test as base } from '@playwright/test';
import { MockUsersBackend } from '../api/mocks/MockUsersBackend';
import { UsersApi } from '../api/UsersApi';
import { env } from '../config/env';
import { recordFailure } from '../support/failureArtifacts';

interface ApiFixtures {
  usersApi: UsersApi;
  /** Auto fixture: classifies and records every API failure. It does not depend on `page`, so no browser starts. */
  failureDiagnostics: void;
}

/**
 * API test entry point: Service Objects over Playwright's `request` context, or over the
 * in-memory backend when `USE_MOCKS=true` (Strategy, `AGENTS.md` [R-MOCK]). Specs never know which.
 */
export const test = base.extend<ApiFixtures>({
  usersApi: async ({ request }, use, testInfo) => {
    // Makes the mode visible in the HTML report, so a green mock run is never mistaken for a real one.
    testInfo.annotations.push({ type: 'api-mode', description: env.USE_MOCKS ? 'mock' : 'real' });
    await use(new UsersApi(env.USE_MOCKS ? new MockUsersBackend() : request));
  },

  failureDiagnostics: [
    async ({}, use, testInfo) => {
      await use();
      await recordFailure(testInfo);
    },
    { auto: true },
  ],
});

// Playwright's expect extended with the domain matchers (toMatchSchema, toShowAmount).
export { expect } from '../support/matchers';
