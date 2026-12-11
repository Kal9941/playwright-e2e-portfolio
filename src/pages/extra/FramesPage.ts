import type { FrameLocator, Locator, Page } from '@playwright/test';
import { ExtraPage } from './ExtraPage';

/** `/nested_frames`: a frameset with a top frameset (left, middle, right) and a bottom frame. */
export class NestedFramesPage extends ExtraPage {
  protected readonly path = '/nested_frames';

  readonly left: Locator;
  readonly middle: Locator;
  readonly right: Locator;
  readonly bottom: Locator;

  constructor(page: Page) {
    super(page);
    const top: FrameLocator = page.frameLocator('frame[name="frame-top"]');
    this.left = top.frameLocator('frame[name="frame-left"]').locator('body');
    this.middle = top.frameLocator('frame[name="frame-middle"]').locator('body');
    this.right = top.frameLocator('frame[name="frame-right"]').locator('body');
    this.bottom = page.frameLocator('frame[name="frame-bottom"]').locator('body');
  }
}

/** `/iframe`: a TinyMCE editor whose document lives in an iframe. */
export class EditorFramePage extends ExtraPage {
  protected readonly path = '/iframe';

  /** The editor's paragraph, inside the TinyMCE iframe. */
  readonly editorParagraph: Locator;

  constructor(page: Page) {
    super(page);
    this.editorParagraph = page.frameLocator('#mce_0_ifr').getByRole('paragraph');
  }
}
