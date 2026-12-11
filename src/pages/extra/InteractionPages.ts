import type { Locator, Page } from '@playwright/test';
import { step } from '../../support/step';
import { ExtraPage } from './ExtraPage';

/** `/hovers`: avatars whose caption (`display: none`) shows only on `:hover`. */
export class HoversPage extends ExtraPage {
  protected readonly path = '/hovers';

  readonly avatars: Locator;

  constructor(page: Page) {
    super(page);
    this.avatars = page.getByRole('img', { name: 'User Avatar' });
  }

  /** Caption of the n-th avatar (0-based): its name heading. */
  caption(index: number): Locator {
    return this.page.getByRole('heading', { name: `name: user${index + 1}` });
  }
}

/** `/basic_auth`: HTTP Basic auth; the page body only loads with valid credentials. */
export class BasicAuthPage extends ExtraPage {
  protected readonly path = '/basic_auth';

  readonly message: Locator;

  constructor(page: Page) {
    super(page);
    this.message = page.getByText('Congratulations! You must have the proper credentials.');
  }
}

/** `/geolocation`: a button that prints `navigator.geolocation` coordinates. */
export class GeolocationPage extends ExtraPage {
  protected readonly path = '/geolocation';

  readonly latitude: Locator;
  readonly longitude: Locator;

  constructor(page: Page) {
    super(page);
    this.latitude = page.locator('#lat-value');
    this.longitude = page.locator('#long-value');
  }

  @step()
  async locate(): Promise<void> {
    await this.page.getByRole('button', { name: 'Where am I?' }).click();
  }
}

/** `/entry_ad`: a modal ad shown a moment after load, over the page content. */
export class EntryAdPage extends ExtraPage {
  protected readonly path = '/entry_ad';

  readonly modal: Locator;
  readonly heading: Locator;
  readonly footerLink: Locator;

  constructor(page: Page) {
    super(page);
    this.modal = page.getByText('This is a modal window');
    this.heading = page.getByRole('heading', { name: 'Entry Ad' });
    this.footerLink = page.getByRole('link', { name: 'Elemental Selenium' });
  }

  /**
   * Registers an `addLocatorHandler` that closes the ad whenever it blocks an action; returns a counter
   * of how many times it ran.
   */
  @step()
  async closeAdWhenItAppears(): Promise<{ calls: number }> {
    const counter = { calls: 0 };
    await this.page.addLocatorHandler(this.modal, async () => {
      counter.calls++;
      await this.page.getByText('Close', { exact: true }).click();
    });
    return counter;
  }

  /** Waits until the ad is actually displayed, without an action (an action would trigger the handler). */
  async waitForAd(): Promise<void> {
    await this.page.waitForFunction(() => {
      const modal = document.getElementById('modal');
      return modal !== null && getComputedStyle(modal).display !== 'none';
    });
  }
}
