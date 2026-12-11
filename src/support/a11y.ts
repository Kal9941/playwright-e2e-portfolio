import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { step } from './step';

/** axe-core scan of the current page, reduced to what the specs assert: the violated rule ids. */
export class A11yScanner {
  constructor(private readonly page: Page) {}

  /** Sorted, unique axe rule ids violated by the page as it is now. */
  @step()
  async violations(): Promise<string[]> {
    const { violations } = await new AxeBuilder({ page: this.page }).analyze();
    return [...new Set(violations.map((v) => v.id))].sort();
  }
}
