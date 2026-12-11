import type { Page } from '@playwright/test';
import { step } from '../../support/step';
import { ExtraPage } from './ExtraPage';

/** `/windows`: a link with `target="_blank"`. */
export class WindowsPage extends ExtraPage {
  protected readonly path = '/windows';

  /** Clicks the link and returns the page it opens in a new tab, loaded. */
  @step()
  async openNewWindow(): Promise<Page> {
    const opened = this.page.context().waitForEvent('page');
    await this.page.getByRole('link', { name: 'Click Here' }).click();
    const newPage = await opened;
    await newPage.waitForLoadState();
    return newPage;
  }
}
