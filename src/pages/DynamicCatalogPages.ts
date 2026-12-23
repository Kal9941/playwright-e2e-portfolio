import type { Locator, Page } from '@playwright/test';
import { step } from '../support/step';
import { BasePage } from './BasePage';

/** Card shared by the three Dynamic Catalog pages: `<id>-name` and `<id>-price` under `data-test=<id>`. */
export interface CatalogCard {
  root: Locator;
  name: Locator;
  price: Locator;
  /** `Loading…` box shown until the card is loaded (lazy load page only). */
  placeholder: Locator;
}

abstract class DynamicCatalogPage extends BasePage {
  /** The parts are found inside the card, so `scan:elements` checks the real card ids against the bundle. */
  protected card(root: Locator): CatalogCard {
    return {
      root,
      name: root.getByTestId(/-name$/),
      price: root.getByTestId(/-price$/),
      placeholder: root.getByTestId(/-placeholder$/),
    };
  }
}

/** Spinner page: the products replace a spinner after a random delay of 0.5 to 3 s. */
export class CatalogSpinnerPage extends DynamicCatalogPage {
  protected readonly path = '/dynamic-catalog-spinner.html';

  readonly spinner: Locator;
  readonly grid: Locator;

  constructor(page: Page) {
    super(page);
    this.spinner = this.byTestId('dynamic-catalog-spinner');
    this.grid = this.byTestId('dynamic-catalog-spinner-grid');
  }

  product(id: number): CatalogCard {
    return this.card(this.byTestId(`spinner-item-${id}`));
  }
}

/** Slider page: one product at a time, the next one every 2 s; a dot per product. */
export class CatalogSliderPage extends DynamicCatalogPage {
  protected readonly path = '/dynamic-catalog-slider.html';

  readonly current: CatalogCard;
  readonly dots: Locator;

  constructor(page: Page) {
    super(page);
    this.current = this.card(this.byTestId('dynamic-catalog-slider-item'));
    this.dots = this.byTestId('dynamic-catalog-slider-dots').getByRole('button');
  }

  /** The dot of a product, by its accessible name (`Show <product>`). */
  dot(productName: string): Locator {
    return this.dots.and(this.page.getByRole('button', { name: `Show ${productName}`, exact: true }));
  }

  @step((productName: string) => `CatalogSliderPage.show ${productName}`)
  async show(productName: string): Promise<void> {
    await this.dot(productName).click();
  }
}

/** Lazy load page: cards come in batches as the end of the list is reached, each one loaded when visible. */
export class CatalogLazyLoadPage extends DynamicCatalogPage {
  protected readonly path = '/dynamic-catalog-lazy-load.html';

  /** Every card, loaded or not: a card's id ends in its number, its parts have a suffix. */
  readonly cards: Locator;
  /** Marker after the last card: reaching it brings the next batch. */
  readonly endOfList: Locator;

  constructor(page: Page) {
    super(page);
    this.cards = page.getByTestId(/^lazy-load-item-\d+$/);
    this.endOfList = this.byTestId('dynamic-catalog-lazy-load-sentinel');
  }

  item(index: number): CatalogCard {
    return this.card(this.byTestId(`lazy-load-item-${index}`));
  }

  @step()
  async scrollToEnd(): Promise<void> {
    await this.endOfList.scrollIntoViewIfNeeded();
  }

  @step((index: number) => `CatalogLazyLoadPage.scrollToItem ${index}`)
  async scrollToItem(index: number): Promise<void> {
    await this.item(index).root.scrollIntoViewIfNeeded();
  }
}
