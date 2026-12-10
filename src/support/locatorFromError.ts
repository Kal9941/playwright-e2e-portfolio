import type { Locator, Page } from '@playwright/test';

/**
 * Rebuilds the locators quoted in a Playwright error message, so the failure
 * trace can probe the very element the test was waiting for.
 *
 * Playwright prints locators as code: `getByTestId('logout-sidebar-link')`,
 * `getByRole('button', { name: 'Open Menu' })`, `locator('.x').first()`.
 * Only a safe subset is parsed (no eval): getByTestId, getByText, getByLabel,
 * getByPlaceholder, getByRole (name/exact), locator, first, last, nth.
 */
const STRING = String.raw`'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"`;
const SEGMENT = new RegExp(
  String.raw`\.?(getByTestId|getByText|getByLabel|getByPlaceholder|getByRole|locator|first|last|nth)\(([^()]*)\)`,
  'g',
);
const CHAIN = new RegExp(
  String.raw`(?:getByTestId|getByText|getByLabel|getByPlaceholder|getByRole|locator)\([^()]*\)(?:\.(?:getByTestId|getByText|getByLabel|getByPlaceholder|getByRole|locator|first|last|nth)\([^()]*\))*`,
  'g',
);

function firstString(args: string): string | undefined {
  const match = new RegExp(STRING).exec(args);
  return match ? (match[1] ?? match[2] ?? '').replace(/\\(['"\\])/g, '$1') : undefined;
}

function roleOptions(args: string): { name?: string; exact?: boolean } {
  const options: { name?: string; exact?: boolean } = {};
  const name = new RegExp(String.raw`name:\s*(?:${STRING})`).exec(args);
  if (name) options.name = (name[1] ?? name[2] ?? '').replace(/\\(['"\\])/g, '$1');
  if (/exact:\s*true/.test(args)) options.exact = true;
  return options;
}

export interface QuotedLocator {
  expression: string;
  locator: Locator;
}

export function locatorsFromError(page: Page, message: string, limit = 6): QuotedLocator[] {
  const expressions = [...new Set(message.match(CHAIN) ?? [])].slice(0, limit);
  const result: QuotedLocator[] = [];

  for (const expression of expressions) {
    let current: Page | Locator = page;
    let valid = true;
    for (const [, method, args = ''] of expression.matchAll(SEGMENT)) {
      const text = firstString(args);
      switch (method) {
        case 'getByTestId':
        case 'getByText':
        case 'getByLabel':
        case 'getByPlaceholder':
        case 'locator':
          if (text === undefined) valid = false;
          else current = current[method](text);
          break;
        case 'getByRole': {
          const role = text as Parameters<Page['getByRole']>[0] | undefined;
          if (!role) valid = false;
          else current = current.getByRole(role, roleOptions(args));
          break;
        }
        case 'first':
        case 'last':
          if (current === page) valid = false;
          else current = (current as Locator)[method]();
          break;
        case 'nth':
          if (current === page) valid = false;
          else current = (current as Locator).nth(Number(args) || 0);
          break;
      }
      if (!valid) break;
    }
    if (valid && current !== page) result.push({ expression, locator: current as Locator });
  }
  return result;
}
