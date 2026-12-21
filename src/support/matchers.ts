import { expect as baseExpect, type Locator } from '@playwright/test';
import { z } from 'zod';

/** Formats cents the way SauceDemo prints money (`$3.20`), as the end of a label (`Tax: $3.20`). */
function amountPattern(cents: number): RegExp {
  const amount = (cents / 100).toFixed(2).replace('.', '\\.');
  return new RegExp(`\\$${amount}$`);
}

/**
 * Domain matchers, registered once with `expect.extend` and re-exported by the fixtures
 * (`src/fixtures/{ui,api}.ts`) as `expect`, so specs and BDD steps get them without imports.
 */
export const expect = baseExpect.extend({
  /**
   * Strict contract check. Use it where the payload is not reused; where the typed data is
   * needed afterwards, `assertContract` (`contract.ts`) returns it. The failure message keeps
   * `Contract violation [<name>]`, so the classifier still reports API_CONTRACT.
   */
  toMatchSchema(received: unknown, schema: z.ZodType, contractName: string) {
    const result = schema.safeParse(received);
    const pass = result.success;
    const message = result.success
      ? () => `${this.utils.matcherHint('toMatchSchema', undefined, undefined, { isNot: this.isNot })}\n\nExpected the payload not to match contract [${contractName}]`
      : () => `Contract violation [${contractName}]:\n${z.prettifyError(result.error)}`;
    return { pass, message, name: 'toMatchSchema', expected: contractName, actual: received };
  },

  /**
   * Performance budget check (`src/data/perfBudgets.ts`): passes when the measured value is at
   * or under the budget. A value that is not a finite number never passes, so a metric the page
   * did not produce cannot slip through as "0 ms". The `Expected:`/`Received:` lines keep the
   * classifier's ASSERTION_MISMATCH category.
   */
  toBeWithinBudget(received: number, budgetMs: number, label: string) {
    const measured = Number.isFinite(received);
    // Jest inverts `pass` under `.not`: a non-measurement must fail both forms, so flip it back.
    const pass = measured ? received <= budgetMs : this.isNot;
    const hint = this.utils.matcherHint('toBeWithinBudget', undefined, undefined, { isNot: this.isNot });
    const shown = measured ? `${received} ms` : `${String(received)} (not a measurement)`;
    const message = () =>
      this.isNot && measured
        ? `${hint}\n\nExpected ${label} to be over the budget\nBudget:   ${budgetMs} ms\nReceived: ${shown}`
        : `${hint}\n\nBudget:   ${label}\nExpected: <= ${budgetMs} ms\nReceived: ${shown}`;
    return { pass, message, name: 'toBeWithinBudget', expected: budgetMs, actual: received };
  },

  /**
   * Web-first money check on a label: retries until the expect timeout, like `toHaveText`,
   * because it delegates to it. Expected value in cents (`toCents`), so the oracle never
   * compares floats.
   */
  async toShowAmount(locator: Locator, expectedCents: number, options?: { timeout?: number }) {
    const expected = `$${(expectedCents / 100).toFixed(2)}`;
    let pass: boolean;
    let actual: unknown;
    try {
      const assertion = this.isNot ? baseExpect(locator).not : baseExpect(locator);
      await assertion.toHaveText(amountPattern(expectedCents), { timeout: options?.timeout ?? this.timeout });
      pass = !this.isNot;
    } catch (error) {
      actual = (error as { matcherResult?: { actual?: unknown } }).matcherResult?.actual;
      pass = this.isNot;
    }
    const message = () =>
      `${this.utils.matcherHint('toShowAmount', undefined, undefined, { isNot: this.isNot })}\n\n` +
      `Locator:  ${locator}\n` +
      `Expected: ${this.isNot ? 'not ' : ''}${this.utils.printExpected(expected)}\n` +
      `Received: ${this.utils.printReceived(actual)}`;
    return { pass, message, name: 'toShowAmount', expected, actual };
  },
});
