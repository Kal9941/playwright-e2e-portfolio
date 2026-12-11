import type { Page } from '@playwright/test';
import { step } from '../../support/step';

/**
 * Base of the extra-target Page Objects (`the-internet.herokuapp.com`, v3 P1-10, `EXTRA_URL`).
 *
 * That site has no `data-test` attributes: locators use roles and visible text first, then a single
 * element id (`#file-upload`) where neither exists — never CSS chains or XPath (`[R-SEL]`).
 */
export abstract class ExtraPage {
  constructor(protected readonly page: Page) {}

  @step()
  async goto(): Promise<void> {
    await this.page.goto(this.path);
  }

  // After the decorated method on purpose (Playwright 1.65 transform, AGENTS.md §5).
  protected abstract readonly path: string;
}
