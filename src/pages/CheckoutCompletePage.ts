import type { Download, Locator, Page } from '@playwright/test';
import { step } from '../support/step';
import { BasePage } from './BasePage';
import { HeaderComponent } from './HeaderComponent';

/** Checkout confirmation page. */
export class CheckoutCompletePage extends BasePage {
  protected readonly path = '/checkout-complete.html';

  readonly header: HeaderComponent;
  readonly title: Locator;
  readonly completeHeader: Locator;
  readonly completeText: Locator;
  readonly backHomeButton: Locator;
  private readonly generatePdfButton: Locator;

  constructor(page: Page) {
    super(page);
    this.header = new HeaderComponent(page);
    this.title = this.byTestId('title');
    this.completeHeader = this.byTestId('complete-header');
    this.completeText = this.byTestId('complete-text');
    this.backHomeButton = this.byTestId('back-to-products');
    this.generatePdfButton = this.byTestId('generate-pdf-order');
  }

  /** "Generate PDF order": the receipt is built in the browser and handed over as a download (P1-10). */
  @step()
  async downloadReceipt(): Promise<Download> {
    const download = this.page.waitForEvent('download');
    await this.generatePdfButton.click();
    return download;
  }
}
