import type { Dialog, Locator, Page } from '@playwright/test';
import { step } from '../../support/step';
import { ExtraPage } from './ExtraPage';

export type DialogKind = 'Alert' | 'Confirm' | 'Prompt';

/** `/javascript_alerts`: three buttons opening an alert, a confirm and a prompt; `#result` echoes the outcome. */
export class JavaScriptAlertsPage extends ExtraPage {
  protected readonly path = '/javascript_alerts';

  readonly result: Locator;

  constructor(page: Page) {
    super(page);
    this.result = page.locator('#result');
  }

  /** Opens one dialog, lets `answer` accept or dismiss it, and returns the dialog that opened. */
  @step()
  async openDialog(kind: DialogKind, answer: (dialog: Dialog) => Promise<void>): Promise<Dialog> {
    const opened = this.page.waitForEvent('dialog');
    const [dialog] = await Promise.all([
      opened.then(async (dialog) => {
        await answer(dialog);
        return dialog;
      }),
      this.page.getByRole('button', { name: `Click for JS ${kind}` }).click(),
    ]);
    return dialog;
  }
}
