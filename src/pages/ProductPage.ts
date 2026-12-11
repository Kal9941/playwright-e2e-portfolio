import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';
import { HeaderComponent } from './HeaderComponent';

/** Product detail page (`/inventory-item.html?id=<SauceDemo id>`), opened from the inventory. */
export class ProductPage extends BasePage {
  protected readonly path = '/inventory-item.html';

  readonly header: HeaderComponent;
  readonly name: Locator;
  readonly description: Locator;
  readonly price: Locator;
  /** Only on the detail page: the signal that the SPA finished rendering it. */
  readonly backButton: Locator;

  constructor(page: Page) {
    super(page);
    this.header = new HeaderComponent(page);
    this.name = this.byTestId('inventory-item-name');
    this.description = this.byTestId('inventory-item-desc');
    this.price = this.byTestId('inventory-item-price');
    this.backButton = this.byTestId('back-to-products');
  }
}
