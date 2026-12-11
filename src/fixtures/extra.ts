import { test as base } from '@playwright/test';
import { EditorFramePage, NestedFramesPage } from '../pages/extra/FramesPage';
import { BasicAuthPage, EntryAdPage, GeolocationPage, HoversPage } from '../pages/extra/InteractionPages';
import { JavaScriptAlertsPage } from '../pages/extra/JavaScriptAlertsPage';
import { ShadowDomPage } from '../pages/extra/ShadowDomPage';
import { UploadPage } from '../pages/extra/UploadPage';
import { WindowsPage } from '../pages/extra/WindowsPage';
import { recordFailure } from '../support/failureArtifacts';
import { FailureTraceRecorder } from '../support/failureTrace';

export interface ExtraFixtures {
  uploadPage: UploadPage;
  nestedFramesPage: NestedFramesPage;
  editorFramePage: EditorFramePage;
  alertsPage: JavaScriptAlertsPage;
  windowsPage: WindowsPage;
  shadowDomPage: ShadowDomPage;
  hoversPage: HoversPage;
  basicAuthPage: BasicAuthPage;
  geolocationPage: GeolocationPage;
  entryAdPage: EntryAdPage;
  /** Auto fixture: the same classified failure diagnosis as the SauceDemo specs. */
  failureDiagnostics: void;
}

/** Entry point of the `extra` project (v3 P1-10, `the-internet.herokuapp.com`). No login, no shared state. */
export const test = base.extend<ExtraFixtures>({
  uploadPage: async ({ page }, use) => use(new UploadPage(page)),
  nestedFramesPage: async ({ page }, use) => use(new NestedFramesPage(page)),
  editorFramePage: async ({ page }, use) => use(new EditorFramePage(page)),
  alertsPage: async ({ page }, use) => use(new JavaScriptAlertsPage(page)),
  windowsPage: async ({ page }, use) => use(new WindowsPage(page)),
  shadowDomPage: async ({ page }, use) => use(new ShadowDomPage(page)),
  hoversPage: async ({ page }, use) => use(new HoversPage(page)),
  basicAuthPage: async ({ page }, use) => use(new BasicAuthPage(page)),
  geolocationPage: async ({ page }, use) => use(new GeolocationPage(page)),
  entryAdPage: async ({ page }, use) => use(new EntryAdPage(page)),

  failureDiagnostics: [
    async ({ page }, use, testInfo) => {
      const recorder = new FailureTraceRecorder(page);
      await use();
      await recordFailure(testInfo, { page, recorder });
    },
    { auto: true },
  ],
});

export { expect } from '@playwright/test';
