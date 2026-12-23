import { expect, test } from '../../src/fixtures/ui';
import { FLOW_PAGES } from '../../src/support/flowPages';
import { pinWebFonts } from '../../src/support/webFonts';

// Pixels differ between operating systems: baselines are generated on Linux by the CI
// `update_snapshots` mode (workflow_dispatch) and compared on Linux only.
const LINUX_ONLY = 'Screenshot baselines are Linux-only (CI update_snapshots mode)';

for (const { name, guest, open, pageObject } of FLOW_PAGES) {
  test.describe(`Visual · ${name}`, { tag: '@visual' }, () => {
    if (guest) test.use({ storageState: { cookies: [], origins: [] } });

    test.beforeEach(async ({ page, flow }) => {
      test.skip(process.platform !== 'linux', LINUX_ONLY);
      await pinWebFonts(page);
      await open(flow);
    });

    test(`Should look the same on ${name}`, async ({ page, flow }) => {
      // The footer carries the copyright year: masked so a new year is not a visual change.
      await expect(page).toHaveScreenshot(`${name}.png`, { fullPage: true, mask: [pageObject(flow).footer] });
    });
  });
}
