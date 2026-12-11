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

  /**
   * Product ids SauceDemo persists for the cart (`localStorage['cart-contents']`, a JSON array in
   * the order added; absent until the first add, measured 2026-12-11). Read-only probe for
   * persistence assertions, typically through `expect.poll`. Deliberately not a `@step`: a poll
   * calls it many times and each call would add a report step.
   */
  async storedCartIds(): Promise<number[]> {
    const raw = await this.page.evaluate(() => localStorage.getItem('cart-contents'));
    return raw ? (JSON.parse(raw) as number[]) : [];
  }

  /** Whether the document is wider than the viewport (a responsive layout never needs it). Probe, not a step. */
  async hasHorizontalScroll(): Promise<boolean> {
    return this.page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  }

  /** The browser's own connectivity flag (`navigator.onLine`), switched by `context.setOffline`. Probe, not a step. */
  async isOnline(): Promise<boolean> {
    return this.page.evaluate(() => navigator.onLine);
  }

  /** The page's `main` landmark: scope of the ARIA structure snapshots (P2-01). */
  get main(): Locator {
    return this.page.getByRole('main');
  }

  /** The page's footer (`contentinfo`): holds the copyright year, masked in screenshots. */
  get footer(): Locator {
    return this.page.getByRole('contentinfo');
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
