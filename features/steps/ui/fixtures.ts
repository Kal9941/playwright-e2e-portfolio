import { mergeTests } from '@playwright/test';
import { createBdd, test as bddTest } from 'playwright-bdd';
import { test as uiTest } from '../../../src/fixtures/ui';

interface BddUiFixtures {
  /**
   * Messages of every JavaScript dialog opened during the scenario (each one is dismissed).
   * A step that requests it starts listening, so request it in the first step of the flow.
   */
  dialogs: string[];
}

/**
 * BDD entry point for UI steps. Merging (instead of re-declaring) keeps the v1 fixtures
 * as the single source: Page Objects, inspector and the failure pipeline are the same ones
 * the plain specs use.
 */
export const test = mergeTests(bddTest, uiTest).extend<BddUiFixtures>({
  dialogs: async ({ page }, use) => {
    const messages: string[] = [];
    page.on('dialog', async (dialog) => {
      messages.push(dialog.message());
      await dialog.dismiss();
    });
    await use(messages);
  },
});

export const { Given, When, Then } = createBdd(test);

export { expect } from '../../../src/fixtures/ui';
