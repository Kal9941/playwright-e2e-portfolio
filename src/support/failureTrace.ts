import type { Page, TestInfo } from '@playwright/test';
import { probeElement, type ElementProbe } from './domProbe';
import { failureMessage, failureStack } from './failureClassifier';
import { locatorsFromError } from './locatorFromError';
import { maskSecrets } from './sanitize';

/**
 * Failure trace — port of cypress-enterprise-suite `traceFalha.js`.
 *
 * Playwright's own trace.zip replays actions, but answering "why was this element
 * not clickable?" still means opening a viewer. This recorder writes a JSON a
 * human or an agent can read directly: browser and window state, the last network
 * calls, console errors of the app and, for every locator quoted in the error,
 * whether it exists, Playwright's own visible/enabled verdict and the computed
 * reasons it is hidden, covered or clipped.
 */
const NETWORK_LIMIT = 80;
const CONSOLE_LIMIT = 60;
const FIXED_PROBES = ['[role="dialog"]', '[role="alert"]', '[role="status"]', '[aria-modal="true"]'];

interface NetworkEntry {
  t: string;
  method: string;
  url: string;
  resourceType: string;
  status?: number;
  failure?: string;
}

interface ConsoleEntry {
  t: string;
  level: string;
  text: string;
}

interface LocatorProbe {
  expression: string;
  count: number;
  visibleToPlaywright?: boolean;
  enabledToPlaywright?: boolean;
  samples: ElementProbe[];
  error?: string;
}

export interface FailureTrace {
  generatedAt: string;
  session: string;
  project: string;
  browser: { name: string; version?: string; headless?: boolean; userAgent?: string };
  test: { file: string; titlePath: string[]; retry: number; durationMs: number; status?: string };
  error: { message: string; stack: string };
  window?: {
    url: string;
    width: number;
    height: number;
    devicePixelRatio: number;
    documentHasFocus: boolean;
    visibilityState: string;
    prefersReducedMotion: boolean;
    activeElement: string;
  };
  locatorsInError: LocatorProbe[];
  fixedProbes: { selector: string; count: number }[];
  network: NetworkEntry[];
  appConsole: ConsoleEntry[];
  pageErrors: ConsoleEntry[];
  playwrightTrace: string;
}

const cut = (text: string, max: number) => (text.length > max ? `${text.slice(0, max)}…` : text);

const push = <T>(list: T[], item: T, limit: number) => {
  list.push(item);
  if (list.length > limit) list.shift();
};

export class FailureTraceRecorder {
  private readonly network: NetworkEntry[] = [];
  private readonly appConsole: ConsoleEntry[] = [];
  private readonly pageErrors: ConsoleEntry[] = [];
  private readonly pending = new Map<object, NetworkEntry>();

  constructor(private readonly page: Page) {
    page.on('request', (request) => {
      const entry: NetworkEntry = {
        t: new Date().toISOString(),
        method: request.method(),
        url: cut(request.url(), 200),
        resourceType: request.resourceType(),
      };
      this.pending.set(request, entry);
      push(this.network, entry, NETWORK_LIMIT);
    });
    page.on('response', (response) => {
      const entry = this.pending.get(response.request());
      if (entry) entry.status = response.status();
    });
    page.on('requestfailed', (request) => {
      const entry = this.pending.get(request);
      if (entry) entry.failure = request.failure()?.errorText ?? 'failed';
    });
    page.on('console', (message) => {
      if (message.type() !== 'error' && message.type() !== 'warning') return;
      push(this.appConsole, { t: new Date().toISOString(), level: message.type(), text: cut(message.text(), 300) }, CONSOLE_LIMIT);
    });
    page.on('pageerror', (error) => {
      push(this.pageErrors, { t: new Date().toISOString(), level: 'pageerror', text: cut(error.message, 300) }, CONSOLE_LIMIT);
    });
  }

  async collect(testInfo: TestInfo, session: string): Promise<FailureTrace> {
    const message = failureMessage(testInfo);
    const testIdAttribute = String(testInfo.project.use.testIdAttribute ?? 'data-testid');
    const browser = this.page.context().browser();
    const alive = !this.page.isClosed();

    const trace: FailureTrace = {
      generatedAt: new Date().toISOString(),
      session,
      project: testInfo.project.name,
      browser: {
        name: browser?.browserType().name() ?? 'unknown',
        version: browser?.version(),
        headless: testInfo.project.use.headless,
      },
      test: {
        file: testInfo.file,
        titlePath: testInfo.titlePath,
        retry: testInfo.retry,
        durationMs: testInfo.duration,
        status: testInfo.status,
      },
      error: {
        message: maskSecrets(cut(message, 2000)),
        stack: maskSecrets(cut(failureStack(testInfo).split('\n').slice(0, 14).join('\n'), 2000)),
      },
      locatorsInError: [],
      fixedProbes: [],
      network: this.network.slice(),
      appConsole: this.appConsole.slice(),
      pageErrors: this.pageErrors.slice(),
      playwrightTrace: `npx playwright show-trace "${testInfo.outputPath('trace.zip')}"`,
    };

    if (!alive) return trace;

    trace.window = await this.page
      .evaluate(() => {
        const active = document.activeElement;
        return {
          url: location.href,
          width: innerWidth,
          height: innerHeight,
          devicePixelRatio,
          documentHasFocus: document.hasFocus(),
          visibilityState: document.visibilityState,
          prefersReducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
          activeElement: active ? `${active.tagName.toLowerCase()}${active.id ? `#${active.id}` : ''}` : 'none',
          userAgent: navigator.userAgent,
        };
      })
      .then(({ userAgent, ...window }) => {
        trace.browser.userAgent = userAgent;
        return window;
      })
      .catch(() => undefined);

    for (const { expression, locator } of locatorsFromError(this.page, message)) {
      const probe: LocatorProbe = { expression, count: 0, samples: [] };
      try {
        probe.count = await locator.count();
        if (probe.count > 0) {
          probe.visibleToPlaywright = await locator.first().isVisible();
          probe.enabledToPlaywright = await locator.first().isEnabled({ timeout: 1_000 }).catch(() => undefined);
          for (let i = 0; i < Math.min(probe.count, 3); i++) {
            probe.samples.push(await locator.nth(i).evaluate(probeElement, testIdAttribute, { timeout: 1_000 }));
          }
        }
      } catch (error) {
        probe.error = cut(String((error as Error).message), 200);
      }
      trace.locatorsInError.push(probe);
    }

    for (const selector of FIXED_PROBES) {
      trace.fixedProbes.push({ selector, count: await this.page.locator(selector).count().catch(() => -1) });
    }

    return trace;
  }
}
