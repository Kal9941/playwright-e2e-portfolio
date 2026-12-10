import type { Locator, Page } from '@playwright/test';

/**
 * Foundation of every Page Object.
 *
 * Locator policy (see `.agents/AGENTS.md` `[R-SEL]`): SauceDemo exposes `data-test`
 * attributes, registered as Playwright's `testIdAttribute` in `playwright.config.ts`,
 * so `getByTestId` is the default strategy. CSS chains and XPath are not allowed.
 */
export abstract class BasePage {
  /** Relative path of the page, resolved against `baseURL`. */
  protected abstract readonly path: string;

  constructor(protected readonly page: Page) {}

  async goto(): Promise<void> {
    await this.page.goto(this.path);
  }

  protected byTestId(testId: string): Locator {
    return this.page.getByTestId(testId);
  }
}
