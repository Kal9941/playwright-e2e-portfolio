import type { TestInfo } from '@playwright/test';

/**
 * Failure classifier: maps a raw Playwright error to one of 9 root-cause categories,
 * each with a recommended first action. It turns "red test + stack trace" into a
 * diagnosis the reader can act on (see `.agents/AGENTS.md` §5 `[R-ERR]`).
 *
 * Rules are evaluated in order: the first match wins, so the most specific
 * signatures come first.
 */
export type FailureCategory =
  | 'API_CONTRACT'
  | 'API_STATUS'
  | 'STRICT_MODE_VIOLATION'
  | 'ELEMENT_NOT_FOUND'
  | 'ELEMENT_NOT_ACTIONABLE'
  | 'ASSERTION_MISMATCH'
  | 'NAVIGATION_NETWORK'
  | 'BROWSER_CLOSED'
  | 'TIMEOUT';

export interface Diagnosis {
  category: FailureCategory | 'UNCLASSIFIED';
  title: string;
  recommendedAction: string;
}

interface Rule extends Diagnosis {
  category: FailureCategory;
  matches: RegExp | ((message: string) => boolean);
}

/**
 * "waiting for <locator>" appears in every call log, including assertions on an element that
 * DID resolve ("locator resolved to … unexpected value"). Only a locator that never resolved
 * is a missing element.
 */
const isElementNotFound = (message: string): boolean =>
  /element\(s\) not found/.test(message) ||
  (/waiting for (getByTestId|getByRole|getByText|getByLabel|getByPlaceholder|locator)/.test(message) &&
    !/locator resolved to/.test(message));

const RULES: readonly Rule[] = [
  {
    category: 'API_CONTRACT',
    matches: /Contract violation \[/,
    title: 'API payload does not match its contract',
    recommendedAction:
      'Read the field list in the error. If the API changed on purpose, update the Zod schema in src/api/schemas.ts; otherwise report the drift.',
  },
  {
    category: 'API_STATUS',
    matches: /HTTP status/,
    title: 'Unexpected HTTP status code',
    recommendedAction:
      'Check the endpoint, method and payload in the request; confirm the API is up before blaming the test.',
  },
  {
    category: 'STRICT_MODE_VIOLATION',
    matches: /strict mode violation/i,
    title: 'Locator matched more than one element',
    recommendedAction:
      'Scope the locator (chain from a parent or filter by text) so it resolves to exactly one element.',
  },
  {
    category: 'ELEMENT_NOT_FOUND',
    matches: isElementNotFound,
    title: 'Element never appeared in the DOM',
    recommendedAction:
      'Confirm the data-test value in the DOM snapshot attached to this test; check whether the page navigated where expected.',
  },
  {
    category: 'ELEMENT_NOT_ACTIONABLE',
    matches: /not (visible|enabled|stable|editable)|intercepts pointer events|outside of the viewport/,
    title: 'Element exists but cannot be interacted with',
    recommendedAction:
      'Look for an overlay, a disabled state or an animation in the trace; wait for the state with a web-first assertion, never a fixed timeout.',
  },
  {
    category: 'ASSERTION_MISMATCH',
    matches: /expect\(.+\)\.\w+\(.*\) failed|Expected:|Received:/,
    title: 'Actual value differs from the expected value',
    recommendedAction:
      'Compare Expected vs Received. Decide whether the product changed (update the oracle) or regressed (report a bug); never weaken the assertion.',
  },
  {
    category: 'NAVIGATION_NETWORK',
    matches: /net::ERR_|NS_ERROR_|page\.goto:|ECONNREFUSED|ENOTFOUND|socket hang up/,
    title: 'Navigation or network failure',
    recommendedAction:
      'Check BASE_URL / API_URL and connectivity to the target; rerun only this test once the target responds.',
  },
  {
    category: 'BROWSER_CLOSED',
    matches: /Target page, context or browser has been closed|browser has disconnected/,
    title: 'Browser or page closed mid-test',
    recommendedAction:
      'Usually a consequence of an earlier timeout or crash: read the first error in the trace, not this one.',
  },
  {
    category: 'TIMEOUT',
    matches: /Test timeout of \d+ms exceeded|Timeout \d+ms exceeded/,
    title: 'Operation exceeded its timeout',
    recommendedAction:
      'Open the trace to find the step that stalled; prefer fixing the wait condition over raising the timeout.',
  },
];

const ANSI_PATTERN = /\u001b\[[0-9;]*m/g;

export function stripAnsi(text: string): string {
  return text.replace(ANSI_PATTERN, '');
}

export function classifyFailure(rawMessage: string): Diagnosis {
  const message = stripAnsi(rawMessage);
  const rule = RULES.find(({ matches }) => (typeof matches === 'function' ? matches(message) : matches.test(message)));
  if (!rule) {
    return {
      category: 'UNCLASSIFIED',
      title: 'Failure did not match any known signature',
      recommendedAction:
        'Read the full error and trace. If it recurs, add its signature to RULES and to .agents/AGENTS.md §2.3.',
    };
  }
  const { matches: _matches, ...diagnosis } = rule;
  return diagnosis;
}

/** Every error message of the test, ANSI-free, in the order Playwright reported them. */
export function failureMessage(testInfo: TestInfo): string {
  return stripAnsi(testInfo.errors.map((error) => error.message ?? error.value ?? '').join('\n'));
}

export function failureStack(testInfo: TestInfo): string {
  return stripAnsi(testInfo.errors.map((error) => error.stack ?? '').join('\n'));
}

export function hasFailed(testInfo: TestInfo): boolean {
  return testInfo.status !== testInfo.expectedStatus;
}
