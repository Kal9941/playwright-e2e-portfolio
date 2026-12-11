import type { Locator, Page } from '@playwright/test';
import { ExtraPage } from './ExtraPage';

/**
 * `/shadowdom`: `<my-paragraph>` custom elements with an open shadow root. The shadow template holds a
 * styled `<p>` (grey background) around a `<slot>`; the page fills the slot with a light-DOM `<span>`.
 */
export class ShadowDomPage extends ExtraPage {
  protected readonly path = '/shadowdom';

  /** The `<p>` inside the first shadow root: Playwright's CSS engine pierces open shadow roots. */
  readonly shadowParagraph: Locator;
  /** The slotted light-DOM text of the first custom element. */
  readonly slottedText: Locator;

  constructor(page: Page) {
    super(page);
    const host = page.locator('my-paragraph').first();
    this.shadowParagraph = host.locator('p');
    this.slottedText = host.locator('span');
  }
}
