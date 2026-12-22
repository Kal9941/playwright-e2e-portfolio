import { expect, type Locator, type Page } from '@playwright/test';
import { step } from '../support/step';

/** Shared app header (cart badge, cart link and side menu), present on every authenticated page. */
export class HeaderComponent {
  readonly cartLink: Locator;
  readonly cartBadge: Locator;
  readonly menuButton: Locator;
  readonly logoutLink: Locator;
  readonly resetAppStateLink: Locator;
  readonly aboutLink: Locator;
  /** Burger icon image inside the menu button (`open-menu`). */
  readonly menuIcon: Locator;
  /** Side menu panel. Third-party container without data-test or role: documented `[R-SEL]` exception. */
  readonly menu: Locator;

  constructor(page: Page) {
    this.menu = page.locator('.bm-menu-wrap');
    this.cartLink = page.getByTestId('shopping-cart-link');
    this.cartBadge = page.getByTestId('shopping-cart-badge');
    // The burger button has no data-test attribute; its accessible name is the next most stable hook.
    this.menuButton = page.getByRole('button', { name: 'Open Menu' });
    this.logoutLink = page.getByTestId('logout-sidebar-link');
    this.resetAppStateLink = page.getByTestId('reset-sidebar-link');
    this.aboutLink = page.getByTestId('about-sidebar-link');
    this.menuIcon = page.getByTestId('open-menu');
  }

  @step()
  async openCart(): Promise<void> {
    await this.cartLink.click();
  }

  /**
   * Waits until the menu library has settled on the current page.
   *
   * Measured app defect (react-burger-menu, see `.agents/AGENTS.md` §4.1): each page mounts a closed
   * menu whose effect first blurs whatever has the focus and then, up to ~600 ms later, sets `hidden`
   * on the menu. Before that, a click opens a menu that the late `hidden` hides again, and a field
   * being filled loses the focus and the text. `hidden` always comes after the blur, so it is the
   * signal that both are over: a state assertion, not a fixed sleep.
   */
  @step()
  async waitUntilSettled(): Promise<void> {
    await expect(this.menu).toHaveAttribute('hidden');
  }

  /** Opens the side menu once the menu library has settled. */
  @step()
  async openMenu(): Promise<void> {
    await this.waitUntilSettled();
    await this.menuButton.click();
    await expect(this.logoutLink).toBeVisible();
  }

  @step()
  async logout(): Promise<void> {
    await this.openMenu();
    await this.logoutLink.click();
  }

  /** Touch variant of `openMenu` for `hasTouch` devices (same settle wait, `tap` instead of `click`). */
  @step()
  async tapOpenMenu(): Promise<void> {
    await this.waitUntilSettled();
    await this.menuButton.tap();
    await expect(this.logoutLink).toBeVisible();
  }
}
