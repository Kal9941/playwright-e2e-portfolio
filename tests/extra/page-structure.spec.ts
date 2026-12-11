import { expect, test } from '../../src/fixtures/extra';

// v3 P1-10: content Playwright reaches outside the main document: frames, native dialogs, new tabs, shadow DOM.
test.describe('Page structure', () => {
  test('Should read every frame of a nested frameset', async ({ nestedFramesPage }) => {
    await nestedFramesPage.goto();

    await expect(nestedFramesPage.left).toHaveText('LEFT');
    await expect(nestedFramesPage.middle).toHaveText('MIDDLE');
    await expect(nestedFramesPage.right).toHaveText('RIGHT');
    await expect(nestedFramesPage.bottom).toHaveText('BOTTOM');
  });

  test('Should read the editor content inside its iframe', async ({ editorFramePage }) => {
    await editorFramePage.goto();

    await expect(editorFramePage.editorParagraph).toHaveText('Your content goes here.');
  });

  test('Should accept a JS alert', async ({ alertsPage }) => {
    await alertsPage.goto();

    const dialog = await alertsPage.openDialog('Alert', (alert) => alert.accept());

    expect(dialog.type()).toBe('alert');
    expect(dialog.message()).toBe('I am a JS Alert');
    await expect(alertsPage.result).toHaveText('You successfully clicked an alert');
  });

  test('Should dismiss a JS confirm', async ({ alertsPage }) => {
    await alertsPage.goto();

    const dialog = await alertsPage.openDialog('Confirm', (confirm) => confirm.dismiss());

    expect(dialog.type()).toBe('confirm');
    await expect(alertsPage.result).toHaveText('You clicked: Cancel');
  });

  test('Should answer a JS prompt', async ({ alertsPage }) => {
    await alertsPage.goto();

    const dialog = await alertsPage.openDialog('Prompt', (prompt) => prompt.accept('playwright'));

    expect(dialog.type()).toBe('prompt');
    expect(dialog.defaultValue()).toBe('');
    await expect(alertsPage.result).toHaveText('You entered: playwright');
  });

  test('Should follow a link into a new tab', async ({ windowsPage, context }) => {
    await windowsPage.goto();

    const newTab = await windowsPage.openNewWindow();

    await expect(newTab).toHaveURL(/\/windows\/new$/);
    await expect(newTab.getByRole('heading', { name: 'New Window' })).toBeVisible();
    expect(context.pages()).toHaveLength(2);
  });

  test('Should style the shadow DOM paragraph and render the slotted text', async ({ shadowDomPage }) => {
    await shadowDomPage.goto();

    // #666 from the shadow template's own <style>: proof the locator reached inside the shadow root.
    await expect(shadowDomPage.shadowParagraph).toHaveCSS('background-color', 'rgb(102, 102, 102)');
    await expect(shadowDomPage.slottedText).toHaveText("Let's have some different text!");
  });
});
