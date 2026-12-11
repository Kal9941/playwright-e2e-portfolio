import { expect, type Locator, type Page } from '@playwright/test';
import type { CheckoutCustomer } from '../data/factories';
import { step } from '../support/step';
import { BasePage } from './BasePage';

/** Checkout step one: customer information form. */
export class CheckoutInfoPage extends BasePage {
  protected readonly path = '/checkout-step-one.html';

  readonly title: Locator;
  readonly firstNameInput: Locator;
  readonly lastNameInput: Locator;
  readonly postalCodeInput: Locator;
  readonly continueButton: Locator;
  readonly cancelButton: Locator;
  readonly errorMessage: Locator;

  constructor(page: Page) {
    super(page);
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
   *
   * Measured app defect (`.agents/AGENTS.md` §4.1): on WebKit, in 1–4% of runs the first field
   * filled right after arriving on this page is cleared ~7 ms later. The fields are re-filled until
   * the form holds every value, so the test asserts the validation rule, not the race.
   */
  @step()
  async fill(customer: Partial<CheckoutCustomer>): Promise<void> {
    const fields = [
      [this.firstNameInput, customer.firstName],
      [this.lastNameInput, customer.lastName],
      [this.postalCodeInput, customer.postalCode],
    ] as const;

    await expect(async () => {
      for (const [input, value] of fields) {
        if (value !== undefined && (await input.inputValue()) !== value) await input.fill(value);
      }
      for (const [input, value] of fields) {
        if (value !== undefined) await expect(input).toHaveValue(value, { timeout: 250 });
      }
    }).toPass({ timeout: 5_000 });
  }

  /**
   * Fills the provided fields once, in form order, without checking what the form kept. For
   * personas whose form corrupts input (problem_user writes the last name into the first name;
   * error_user throws on the last name), where `fill()` would retry until its timeout.
   */
  @step()
  async fillOnce(customer: Partial<CheckoutCustomer>): Promise<void> {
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
