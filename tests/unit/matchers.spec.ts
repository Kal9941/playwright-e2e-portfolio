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
});
