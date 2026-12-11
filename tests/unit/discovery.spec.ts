import { expect, test } from '@playwright/test';
import { executedRanges, testIdsByExecution } from '../../src/support/discovery/coverage';
import { compareTestIds, extractBundleTestIds, extractPageObjectTestIds } from '../../src/support/discovery/elements';
import { auditApiRoutes } from '../../src/support/discovery/routes';

// Snippets shaped like the real SauceDemo bundle (measured 2026-12-11) and the real Page Objects.
const BUNDLE = [
  '(0,V.jsx)(`div`,{"data-test":`inventory-item`,children:x})',
  '(0,V.jsx)(`img`,{"data-test":`item-${i}-title-link`})',
  '(0,V.jsx)(Na,{testId:`remove-${s.replace(/\\s+/g,`-`)}`})',
  'o=r===`Remove`?`remove`:`add-to-cart`',
  '(0,V.jsx)(`span`,{"data-test":`shopping-cart-badge`})',
  '(0,V.jsx)(`div`,{"data-test":`dynamic-catalog-spinner`})',
].join(';');

test.describe('Discovery: elements', () => {
  test('Should read exact ids and template prefixes from the bundle', () => {
    const ids = extractBundleTestIds(BUNDLE);

    expect(ids.exact).toEqual(['dynamic-catalog-spinner', 'inventory-item', 'shopping-cart-badge']);
    expect(ids.templates).toEqual([
      { prefix: 'item-', suffix: '-title-link' },
      { prefix: 'remove-', suffix: '' },
    ]);
  });

  test('Should read static and template ids from Page Object sources', () => {
    const ids = extractPageObjectTestIds([
      { path: 'src/pages/A.ts', text: "this.badge = page.getByTestId('shopping-cart-badge');" },
      { path: 'src/pages/B.ts', text: 'return this.byTestId(`add-to-cart-${slug}`);' },
    ]);

    expect(ids).toEqual([
      { id: 'shopping-cart-badge', file: 'src/pages/A.ts', template: null },
      { id: 'add-to-cart-${slug}', file: 'src/pages/B.ts', template: { prefix: 'add-to-cart-', suffix: '' } },
    ]);
  });

  test('Should flag a Page Object id the bundle lost and list bundle ids no Page Object uses', () => {
    const report = compareTestIds(extractBundleTestIds(BUNDLE), BUNDLE, [
      { id: 'inventory-item', file: 'a', template: null },
      { id: 'item-${id}-title-link', file: 'a', template: { prefix: 'item-', suffix: '-title-link' } },
      { id: 'remove-${slug}', file: 'a', template: { prefix: 'remove-', suffix: '' } },
      // Built by composition in the bundle (`add-to-cart` + slug): found through the literal prefix.
      { id: 'add-to-cart-${slug}', file: 'a', template: { prefix: 'add-to-cart-', suffix: '' } },
      { id: 'checkout-button', file: 'b', template: null },
    ]);

    expect(report.missing.map((entry) => entry.id)).toEqual(['checkout-button']);
    expect(report.unused).toEqual(['dynamic-catalog-spinner', 'shopping-cart-badge']);
  });
});

test.describe('Discovery: API routes', () => {
  test('Should count the spec files that call each UsersApi method and flag the untested ones', () => {
    const api = [
      "  @step('GET /users')\n  async list(): Promise<HttpResponse> {",
      '  @step((id: number) => `DELETE /users/${id}`)\n  async remove(id: number): Promise<HttpResponse> {',
      '  private async send(): Promise<void> {',
    ].join('\n');

    const audit = auditApiRoutes(api, [
      { path: 'tests/api/users.spec.ts', text: 'await usersApi.list(); await usersApi.list();' },
      { path: 'features/steps/api.ts', text: 'await usersApi.list();' },
    ]);

    expect(audit).toEqual([
      { method: 'list', route: 'GET /users', files: ['features/steps/api.ts', 'tests/api/users.spec.ts'] },
      { method: 'remove', route: 'DELETE /users/${id}', files: [] },
    ]);
  });
});

test.describe('Discovery: JS coverage', () => {
  // V8 block coverage: the function range first, then nested blocks; the innermost range holds the count.
  const functions = [
    { ranges: [{ startOffset: 0, endOffset: 100, count: 1 }, { startOffset: 40, endOffset: 60, count: 0 }] },
    { ranges: [{ startOffset: 100, endOffset: 120, count: 0 }] },
  ];

  test('Should keep only executed bytes, honoring nested unexecuted blocks', () => {
    expect(executedRanges(functions)).toEqual([
      { start: 0, end: 40 },
      { start: 60, end: 100 },
    ]);
  });

  test('Should split data-test ids by whether their code ran', () => {
    // `ran-id` starts at byte 10 (executed), `skipped-id` at byte 42 (inside the unexecuted 40-60 block).
    const source = `${'x'.repeat(10)}"data-test":\`ran-id\`${'x'.repeat(12)}"data-test":\`skipped-id\`${'x'.repeat(80)}`;
    const ranges = executedRanges(functions);

    expect(testIdsByExecution(source, ranges)).toEqual({ ran: ['ran-id'], notRan: ['skipped-id'] });
  });
});
