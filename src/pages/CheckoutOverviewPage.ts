import type { Locator, Page } from '@playwright/test';
import { parseMoney } from '../support/money';
import { step } from '../support/step';
import { BasePage } from './BasePage';

export interface OrderSummary {
  itemTotal: number;
  tax: number;
  total: number;
}

/** Checkout step two: order overview with item total, tax and grand total. */
export class CheckoutOverviewPage extends BasePage {
  protected readonly path = '/checkout-step-two.html';

  readonly title: Locator;
  readonly itemNames: Locator;
  readonly itemTotalLabel: Locator;
  readonly taxLabel: Locator;
  readonly totalLabel: Locator;
  readonly finishButton: Locator;

  constructor(page: Page) {
    super(page);
    this.title = this.byTestId('title');
    this.itemNames = this.byTestId('inventory-item-name');
    this.itemTotalLabel = this.byTestId('subtotal-label');
    this.taxLabel = this.byTestId('tax-label');
    this.totalLabel = this.byTestId('total-label');
    this.finishButton = this.byTestId('finish');
  }

  @step()
  async getSummary(): Promise<OrderSummary> {
    return {
      itemTotal: parseMoney(await this.itemTotalLabel.innerText()),
      tax: parseMoney(await this.taxLabel.innerText()),
      total: parseMoney(await this.totalLabel.innerText()),
    };
  }

  @step()
  async finish(): Promise<void> {
    await this.finishButton.click();
  }
}
