import type { Locator, Page } from '@playwright/test';
import { step } from '../support/step';

/**
 * Foundation of every Page Object.
 *
 * Locator policy (see `.agents/AGENTS.md` `[R-SEL]`): SauceDemo exposes `data-test`
 * attributes, registered as Playwright's `testIdAttribute` in `playwright.config.ts`,
 * so `getByTestId` is the default strategy. CSS chains and XPath are not allowed.
 */
export abstract class BasePage {
  constructor(protected readonly page: Page) {}

  @step()
  async goto(): Promise<void> {
    await this.page.goto(this.path);
  }

  protected byTestId(testId: string): Locator {
    return this.page.getByTestId(testId);
  }

  // Keep this abstract field AFTER the decorated methods: Playwright's transform (1.65) throws
  // "Cannot read properties of undefined (reading 'call')" at import when an abstract field
  // precedes a decorated method (AGENTS.md §5).
  /** Relative path of the page, resolved against `baseURL`. */
  protected abstract readonly path: string;
}
