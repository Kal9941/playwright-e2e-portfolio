import { test } from '@playwright/test';

type AsyncMethod<This, Args extends unknown[], Return> = (this: This, ...args: Args) => Promise<Return>;

/**
 * Method decorator (TC39) that runs a Page Object / Service Object action as a boxed `test.step`.
 *
 * - The HTML report and the trace show the action as one readable step.
 * - `box: true` makes a failure inside the action point to the line of the caller (the spec or
 *   the BDD step), not to the Page Object internals; the error message, and so the failure
 *   classifier and trace probes, stay unchanged.
 *
 * Default name: `<Class>.<method>`. Pass a string or a function of the call arguments for a
 * domain name, e.g. `@step((id: number) => \`GET /users/${id}\`)`.
 */
export function step<NameArgs extends unknown[] = []>(name?: string | ((...args: NameArgs) => string)) {
  // The name function may read only the leading arguments (e.g. the id), so the method may take more.
  return function <This, Args extends [...NameArgs, ...unknown[]], Return>(
    target: AsyncMethod<This, Args, Return>,
    context: ClassMethodDecoratorContext<This, AsyncMethod<This, Args, Return>>,
  ): AsyncMethod<This, Args, Return> {
    // Must stay `async` with `return await`: Playwright builds the boxed stack after an internal
    // await, so only awaiting frames survive, and it drops the first one as the `test.step` caller.
    // A non-async wrapper is missing from that stack, the caller's frame is dropped instead and a
    // boxed failure loses its source line (measured 2026-12-11, AGENTS.md §5).
    return async function (this: This, ...args: Args): Promise<Return> {
      const label =
        typeof name === 'function'
          ? name(...(args as unknown as NameArgs))
          : (name ?? `${(this as object).constructor.name}.${String(context.name)}`);
      return await test.step(label, () => target.call(this, ...args), { box: true });
    };
  };
}
