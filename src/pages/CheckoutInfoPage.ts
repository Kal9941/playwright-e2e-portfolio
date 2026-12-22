import { expect, type Locator, type Page } from '@playwright/test';
import type { CheckoutCustomer } from '../data/factories';
import { step } from '../support/step';
import { BasePage } from './BasePage';
import { HeaderComponent } from './HeaderComponent';

/** Checkout step one: customer information form. */
export class CheckoutInfoPage extends BasePage {
  protected readonly path = '/checkout-step-one.html';

  readonly header: HeaderComponent;
  readonly title: Locator;
  readonly firstNameInput: Locator;
  readonly lastNameInput: Locator;
  readonly postalCodeInput: Locator;
  readonly continueButton: Locator;
  readonly cancelButton: Locator;
  readonly errorMessage: Locator;

  constructor(page: Page) {
    super(page);
    this.header = new HeaderComponent(page);
    this.title = this.byTestId('title');
    this.firstNameInput = this.byTestId('firstName');
    this.lastNameInput = this.byTestId('lastName');
    this.postalCodeInput = this.byTestId('postalCode');
    this.continueButton = this.byTestId('continue');
    this.cancelButton = this.byTestId('cancel');
    this.errorMessage = this.byTestId('error');
  }

  /**
   * Fills only the provided fields, so each required-field rule can be exercised in isolation,
   * and confirms the form really holds them before returning.
   */
  @step()
  async fill(customer: Partial<CheckoutCustomer>): Promise<void> {
    await this.fillOnce(customer);

    if (customer.firstName !== undefined) await expect(this.firstNameInput).toHaveValue(customer.firstName);
    if (customer.lastName !== undefined) await expect(this.lastNameInput).toHaveValue(customer.lastName);
    if (customer.postalCode !== undefined) await expect(this.postalCodeInput).toHaveValue(customer.postalCode);
  }

  /**
   * Fills the provided fields in form order, without checking what the form kept. For personas whose
   * form corrupts input (problem_user writes the last name into the first name; error_user throws on
   * the last name), where the check in `fill()` would fail.
   *
   * The header menu blurs the active field while it mounts (`HeaderComponent.waitUntilSettled`), so
   * the text of a field filled right after arriving would be lost: wait for the menu first.
   */
  @step()
  async fillOnce(customer: Partial<CheckoutCustomer>): Promise<void> {
    await expect(this.firstNameInput).toBeVisible();
    await this.header.waitUntilSettled();

    if (customer.firstName !== undefined) await this.firstNameInput.fill(customer.firstName);
    if (customer.lastName !== undefined) await this.lastNameInput.fill(customer.lastName);
    if (customer.postalCode !== undefined) await this.postalCodeInput.fill(customer.postalCode);
  }

  @step()
  async submit(customer: Partial<CheckoutCustomer>): Promise<void> {
    await this.fill(customer);
    await this.continueButton.click();
  }
}
