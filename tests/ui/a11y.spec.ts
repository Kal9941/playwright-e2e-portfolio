import { A11Y_BASELINE } from '../../src/data/a11yBaseline';
import { expect, test } from '../../src/fixtures/ui';
import { FLOW_PAGES } from '../../src/support/flowPages';

// Measured on all 3 engines (2026-12-11): SauceDemo has no <h1>, and the login logo sits outside a landmark.
const MISSING_LANDMARKS = {
  type: 'known-defect',
  description: 'SauceDemo pages have no <h1> (axe page-has-heading-one); login logo outside a landmark (region)',
};

for (const { name, guest, open, pageObject } of FLOW_PAGES) {
  test.describe(`Accessibility · ${name}`, { tag: '@a11y' }, () => {
    if (guest) test.use({ storageState: { cookies: [], origins: [] } });

    test.beforeEach(async ({ flow }) => {
      await open(flow);
    });

    test(`Should match the known axe violations on ${name}`, {
      tag: '@known-defect',
      annotation: MISSING_LANDMARKS,
    }, async ({ a11y }) => {
      expect(await a11y.violations()).toEqual(A11Y_BASELINE[name]);
    });

    test(`Should keep the ${name} structure`, async ({ flow }) => {
      await expect(pageObject(flow).main).toMatchAriaSnapshot({ name: `${name}.aria.yml` });
    });
  });
}
