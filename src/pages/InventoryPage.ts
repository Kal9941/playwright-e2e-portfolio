import type { Locator, Page } from '@playwright/test';
import type { ProductSlug } from '../data/products';
import { step } from '../support/step';
import { BasePage } from './BasePage';
import { HeaderComponent } from './HeaderComponent';

export type SortOption = 'az' | 'za' | 'lohi' | 'hilo';

export class InventoryPage extends BasePage {
  protected readonly path = '/inventory.html';

  readonly header: HeaderComponent;
  readonly title: Locator;
  readonly items: Locator;
  readonly itemNames: Locator;
  readonly itemPrices: Locator;
  readonly sortSelect: Locator;

  constructor(page: Page) {
    super(page);
    this.header = new HeaderComponent(page);
    this.title = this.byTestId('title');
    this.items = this.byTestId('inventory-item');
    this.itemNames = this.byTestId('inventory-item-name');
    this.itemPrices = this.byTestId('inventory-item-price');
    this.sortSelect = this.byTestId('product-sort-container');
  }

  addToCartButton(slug: ProductSlug): Locator {
    return this.byTestId(`add-to-cart-${slug}`);
  }

  removeButton(slug: ProductSlug): Locator {
    return this.byTestId(`remove-${slug}`);
  }

  @step()
  async addToCart(...slugs: ProductSlug[]): Promise<void> {
    for (const slug of slugs) {
      await this.addToCartButton(slug).click();
    }
  }

  @step()
  async removeFromCart(slug: ProductSlug): Promise<void> {
    await this.removeButton(slug).click();
  }

  @step()
  async sortBy(option: SortOption): Promise<void> {
    await this.sortSelect.selectOption(option);
  }

  @step()
  async getPrices(): Promise<number[]> {
    const labels = await this.itemPrices.allTextContents();
    return labels.map((label) => Number(label.replace('$', '')));
  }
}
