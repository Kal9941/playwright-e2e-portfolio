import path from 'node:path';
import { expect, type Dialog, type Locator, type Page } from '@playwright/test';
import { PRODUCTS, type ProductSlug } from '../data/products';
import { step } from '../support/step';
import { BasePage } from './BasePage';
import { HeaderComponent } from './HeaderComponent';

export type SortOption = 'az' | 'za' | 'lohi' | 'hilo';

export class InventoryPage extends BasePage {
  /** `toHaveScreenshot` stylePath that hides the random visual_user prices (see the CSS file). */
  static readonly HIDE_PRICES_STYLE_PATH = path.join(__dirname, 'styles', 'hide-prices.css');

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

  /** Product image, by the data-test SauceDemo derives from the product name. */
  itemImage(slug: ProductSlug): Locator {
    return this.byTestId(`inventory-item-${slug}-img`);
  }

  /** Product title link (`item-<id>-title-link`): opens the detail page of that product. */
  itemTitleLink(slug: ProductSlug): Locator {
    return this.byTestId(`item-${PRODUCTS[slug].id}-title-link`);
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

  /**
   * Sorts and returns the text of every JavaScript dialog the page raised meanwhile (error_user
   * alerts on sort). Dismissing them here keeps the page usable; an empty list means no dialog.
   */
  @step()
  async sortByCollectingDialogs(option: SortOption): Promise<string[]> {
    const messages: string[] = [];
    const onDialog = (dialog: Dialog) => {
      messages.push(dialog.message());
      void dialog.dismiss();
    };
    this.page.on('dialog', onDialog);
    try {
      await this.sortSelect.selectOption(option);
    } finally {
      this.page.off('dialog', onDialog);
    }
    return messages;
  }

  /**
   * Product images by outcome: `loaded` (has pixels) or `broken` (finished without pixels: failed or
   * aborted); images still loading count in neither, so a poll settles only on a final state. Probe for
   * `expect.poll`, not a `@step`: a poll calls it many times.
   */
  async imageLoadState(): Promise<{ loaded: number; broken: number }> {
    return this.items.getByRole('img').evaluateAll((images) => {
      const done = (images as HTMLImageElement[]).filter((image) => image.complete);
      const loaded = done.filter((image) => image.naturalWidth > 0).length;
      return { loaded, broken: done.length - loaded };
    });
  }

  /** File names of the product images in display order, without the bundler hash (`sl-404.jpg`). */
  @step()
  async getImageFiles(): Promise<string[]> {
    const sources = await this.items.getByRole('img').evaluateAll((images) =>
      images.map((image) => (image as HTMLImageElement).getAttribute('src') ?? ''),
    );
    return sources.map((src) => (src.split('/').pop() ?? '').replace(/-[\w-]{8}(\.\w+)$/, '$1'));
  }

  /** Opens a product's detail page and waits for it (problem_user lands on the next id's page). */
  @step()
  async openProduct(slug: ProductSlug): Promise<void> {
    await this.itemTitleLink(slug).click();
    // WebKit updates the URL before the SPA renders the page: wait for a detail-only element.
    await expect(this.page).toHaveURL(/\/inventory-item\.html\?id=\d+$/);
    await expect(this.byTestId('back-to-products')).toBeVisible();
  }

  @step()
  async getPrices(): Promise<number[]> {
    const labels = await this.itemPrices.allTextContents();
    return labels.map((label) => Number(label.replace('$', '')));
  }
}
