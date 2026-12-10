import { expect, test } from '@playwright/test';
import { classifyFailure } from '../../src/support/failureClassifier';

/**
 * Regression tests for the failure classifier, fed with real Playwright error
 * messages captured while building this suite (`.agents/HISTORICO.md`, 2026-12-10).
 * A wrong category sends the reader to the wrong first action, so each signature is pinned.
 */
const MESSAGES = {
  assertionOnResolvedElement: `Error: expect(locator).toHaveText(expected) failed

Locator:  getByTestId('error')
Expected: "Error: Postal Code is required"
Received: "Error: First Name is required"
Timeout:  5000ms

Call log:
  - Expect "toHaveText" getByTestId('error') with timeout 5000ms
  - waiting for getByTestId('error')
    13 × locator resolved to <h3 role="alert" data-test="error">…</h3>
       - unexpected value "Error: First Name is required"`,
  elementNeverRendered: `Error: expect(locator).toBeVisible() failed

Locator: getByTestId('does-not-exist')
Expected: visible
Timeout: 1000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 1000ms
  - waiting for getByTestId('does-not-exist')`,
  actionOnHiddenElement: `Error: locator.click: Timeout 10000ms exceeded.
Call log:
  - waiting for getByTestId('logout-sidebar-link')
    - locator resolved to <a href="#" id="logout_sidebar_link" data-test="logout-sidebar-link">Logout</a>
  - attempting click action
    - element is not visible`,
  contract: `ContractViolationError: Contract violation [GET /users/:id]:
✖ Invalid input: expected string, received number
  → at id`,
  status: `Error: HTTP status

expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 404`,
  strictMode: `Error: locator.click: Error: strict mode violation: getByTestId('inventory-item') resolved to 6 elements`,
  testTimeout: 'Test timeout of 30000ms exceeded.',
  network: 'Error: page.goto: net::ERR_NAME_NOT_RESOLVED at https://www.saucedemo.invalid/',
  browserClosed: 'Error: locator.click: Target page, context or browser has been closed',
} as const;

const EXPECTED: Record<keyof typeof MESSAGES, string> = {
  assertionOnResolvedElement: 'ASSERTION_MISMATCH',
  elementNeverRendered: 'ELEMENT_NOT_FOUND',
  actionOnHiddenElement: 'ELEMENT_NOT_ACTIONABLE',
  contract: 'API_CONTRACT',
  status: 'API_STATUS',
  strictMode: 'STRICT_MODE_VIOLATION',
  testTimeout: 'TIMEOUT',
  network: 'NAVIGATION_NETWORK',
  browserClosed: 'BROWSER_CLOSED',
};

test.describe('Failure classifier', () => {
  for (const [name, message] of Object.entries(MESSAGES) as [keyof typeof MESSAGES, string][]) {
    test(`Should classify ${name} as ${EXPECTED[name]}`, () => {
      expect(classifyFailure(message).category).toBe(EXPECTED[name]);
    });
  }

  test('Should fall back to UNCLASSIFIED with a recommended action', () => {
    const diagnosis = classifyFailure('Something nobody has seen before');

    expect(diagnosis.category).toBe('UNCLASSIFIED');
    expect(diagnosis.recommendedAction).toContain('RULES');
  });

  test('Should ignore ANSI color codes in the message', () => {
    expect(classifyFailure('\u001b[31mTest timeout of 30000ms exceeded.\u001b[39m').category).toBe('TIMEOUT');
  });
});
