import { writeFile } from 'node:fs/promises';
import { expect, test } from '../../src/fixtures/extra';

// v3 P1-10: file transfer from the browser side. The receipt download lives in tests/ui/checkout.spec.ts.
test.describe('Files', () => {
  test('Should upload a file through the file input', async ({ uploadPage }, testInfo) => {
    // The site lists uploads publicly: a neutral name and content, written per test.
    const file = testInfo.outputPath('playwright-upload.txt');
    await writeFile(file, 'Playwright upload check');

    await uploadPage.goto();
    await uploadPage.upload(file);

    await expect(uploadPage.heading).toHaveText('File Uploaded!');
    await expect(uploadPage.uploadedFiles).toHaveText('playwright-upload.txt');
  });

  test('Should open a multi-file chooser from the drop zone', async ({ uploadPage }) => {
    await uploadPage.goto();

    const chooser = await uploadPage.openDropZoneChooser();

    expect(chooser.isMultiple()).toBe(true);
  });
});
