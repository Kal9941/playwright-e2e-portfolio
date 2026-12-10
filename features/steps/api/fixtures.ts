import { mergeTests } from '@playwright/test';
import { createBdd, test as bddTest } from 'playwright-bdd';
import type { HttpResponse } from '../../../src/api/http';
import type { UserPayload } from '../../../src/data/factories';
import { test as apiTest } from '../../../src/fixtures/api';

/** State shared between the steps of one scenario (a fresh object per test). */
export interface ApiScenario {
  response?: HttpResponse;
  /** Payload sent by a mutation step, kept for the echo assertions. */
  payload?: UserPayload;
  /** Target id of a PUT step. */
  userId?: number;
}

/** BDD entry point for API steps, merged with the v1 API fixtures (Service Objects + failure pipeline). */
export const test = mergeTests(bddTest, apiTest).extend<{ scenario: ApiScenario }>({
  scenario: async ({}, use) => {
    await use({});
  },
});

export const { Given, When, Then } = createBdd(test);

/** Returns the response stored by a previous When step, failing clearly if none was sent. */
export function lastResponse(scenario: ApiScenario): HttpResponse {
  if (!scenario.response) {
    throw new Error('No response recorded: a "When the client sends ..." step must run first');
  }
  return scenario.response;
}

export { expect } from '../../../src/fixtures/api';
