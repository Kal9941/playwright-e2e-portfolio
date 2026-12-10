import type { Locator, Page } from '@playwright/test';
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

  constructor(page: Page) {
    super(page);
    this.header = new HeaderComponent(page);
    this.title = this.byTestId('title');
    this.completeHeader = this.byTestId('complete-header');
    this.completeText = this.byTestId('complete-text');
    this.backHomeButton = this.byTestId('back-to-products');
  }
}
