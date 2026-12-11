import type { Locator, Page } from '@playwright/test';
import type { ProductSlug } from '../data/products';
import { step } from '../support/step';
import { BasePage } from './BasePage';
import { HeaderComponent } from './HeaderComponent';

export class CartPage extends BasePage {
  protected readonly path = '/cart.html';

  readonly header: HeaderComponent;
  readonly title: Locator;
  readonly items: Locator;
  readonly itemNames: Locator;
  readonly checkoutButton: Locator;
  readonly continueShoppingButton: Locator;

  constructor(page: Page) {
    super(page);
    this.header = new HeaderComponent(page);
    this.title = this.byTestId('title');
    this.items = this.byTestId('inventory-item');
    this.itemNames = this.byTestId('inventory-item-name');
    this.checkoutButton = this.byTestId('checkout');
    this.continueShoppingButton = this.byTestId('continue-shopping');
  }

  @step()
  async removeItem(slug: ProductSlug): Promise<void> {
    await this.byTestId(`remove-${slug}`).click();
  }

  @step()
  async checkout(): Promise<void> {
    await this.checkoutButton.click();
  }
}
