import { test as base, type APIRequestContext } from '@playwright/test';
import { MockUsersBackend } from '../api/mocks/MockUsersBackend';
import { UsersApi } from '../api/UsersApi';
import { env } from '../config/env';
import { recordFailure } from '../support/failureArtifacts';

export type ApiMode = 'real' | 'mock';

/** Options a project sets in `use` (see the `api-mock` / `bdd-api-mock` projects). */
export interface ApiOptions {
  /** API transport: `real` hits JSONPlaceholder, `mock` the in-memory backend (`AGENTS.md` [R-MOCK]). */
  apiMode: ApiMode;
}

interface ApiFixtures {
  usersApi: UsersApi;
  /** Auto fixture: classifies and records every API failure. It does not depend on `page`, so no browser starts. */
  failureDiagnostics: void;
}

interface ApiWorkerFixtures {
  /**
   * One HTTP context per worker, shared by its tests (connection reuse instead of a new
   * context per test), built from the project's `baseURL` and headers and disposed at the end.
   */
  apiContext: APIRequestContext;
}

/**
 * API test entry point: Service Objects over a worker-scoped request context, or over the
 * in-memory backend when `apiMode` is `mock` (Strategy, `AGENTS.md` [R-MOCK]). Specs never know which.
 */
export const test = base.extend<ApiFixtures & ApiOptions, ApiWorkerFixtures>({
  // Option fixture: a project overrides it in `use`; the default still honors USE_MOCKS.
  apiMode: [env.USE_MOCKS ? 'mock' : 'real', { option: true }],

  apiContext: [
    async ({ playwright }, use, workerInfo) => {
      const { baseURL, extraHTTPHeaders } = workerInfo.project.use;
      const context = await playwright.request.newContext({ baseURL, extraHTTPHeaders });
      await use(context);
      await context.dispose();
    },
    { scope: 'worker' },
  ],

  usersApi: async ({ apiMode, apiContext }, use, testInfo) => {
    // Makes the mode visible in the HTML report, so a green mock run is never mistaken for a real one.
    testInfo.annotations.push({ type: 'api-mode', description: apiMode });
    await use(new UsersApi(apiMode === 'mock' ? new MockUsersBackend() : apiContext));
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
