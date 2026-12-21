import { test } from '@playwright/test';
import { EmptyObjectSchema } from '../../src/api/schemas';
import { classifyFailure } from '../../src/support/failureClassifier';
import { expect } from '../../src/support/matchers';

/**
 * Pins the domain matchers that need no browser. `toShowAmount` delegates to `toHaveText` on a
 * real page, so it is proved by `checkout.spec › Checkout › Should calculate item total, …`.
 */
test.describe('Domain matchers', () => {
  test('Should pass toMatchSchema when the payload fits the strict contract', () => {
    expect({}).toMatchSchema(EmptyObjectSchema, 'DELETE /users/:id');
  });

  test('Should fail toMatchSchema with a message the classifier labels API_CONTRACT', () => {
    let message = '';
    try {
      expect({ unexpected: true }).toMatchSchema(EmptyObjectSchema, 'DELETE /users/:id');
    } catch (error) {
      message = (error as Error).message;
    }

    expect(message).toContain('Contract violation [DELETE /users/:id]');
    expect(message).toContain('unexpected');
    expect(classifyFailure(message).category).toBe('API_CONTRACT');
  });

  test('Should support .not on toMatchSchema', () => {
    expect({ unexpected: true }).not.toMatchSchema(EmptyObjectSchema, 'DELETE /users/:id');
    expect(() => expect({}).not.toMatchSchema(EmptyObjectSchema, 'DELETE /users/:id')).toThrow(
      'Expected the payload not to match contract [DELETE /users/:id]',
    );
  });

  test('Should pass toBeWithinBudget at or under the budget', () => {
    expect(400).toBeWithinBudget(500, 'inventory LCP');
    expect(500).toBeWithinBudget(500, 'inventory LCP');
  });

  test('Should fail toBeWithinBudget with a message the classifier labels ASSERTION_MISMATCH', () => {
    let message = '';
    try {
      expect(612).toBeWithinBudget(500, 'inventory LCP');
    } catch (error) {
      message = (error as Error).message;
    }

    expect(message).toContain('inventory LCP');
    expect(message).toMatch(/Expected: .*500/);
    expect(message).toMatch(/Received: .*612/);
    expect(classifyFailure(message).category).toBe('ASSERTION_MISMATCH');
  });

  test('Should fail toBeWithinBudget when the value is not a measurement', () => {
    expect(() => expect(Number.NaN).toBeWithinBudget(500, 'inventory LCP')).toThrow('not a measurement');
    expect(() => expect(Number.NaN).not.toBeWithinBudget(500, 'inventory LCP')).toThrow('not a measurement');
  });

  test('Should support .not on toBeWithinBudget', () => {
    expect(612).not.toBeWithinBudget(500, 'inventory LCP');
    expect(() => expect(400).not.toBeWithinBudget(500, 'inventory LCP')).toThrow('over the budget');
  });
});
