import fs from 'node:fs';
import path from 'node:path';
import type { Page, TestInfo } from '@playwright/test';
import { classifyFailure, failureMessage, hasFailed, type Diagnosis } from './failureClassifier';
import type { FailureTrace, FailureTraceRecorder } from './failureTrace';
import { maskSecrets, sanitizeHtml } from './sanitize';
import { REPORTS_DIR, failuresDir, sessionLabel, slugify, traceDir } from './session';

/**
 * Failure artifacts — port of the `afterEach` writer of cypress-enterprise-suite `e2e.js`.
 *
 * Per failed test (written by the worker):
 *   reports/failures/<SESSION_LABEL>/entries/<test>.json   one record per failure (input of the consolidation)
 *   reports/failures/<SESSION_LABEL>/last-failure.json|.log  the most recent failure
 *   reports/failures/<SESSION_LABEL>/last-failure-dom.html  real DOM at the moment of the failure (UI only)
 *   reports/trace/<SESSION_LABEL>/<test>.json + reports/trace/last.json   failure trace (UI only)
 * Per run (written by `globalTeardown`): failures.json and failures.log, consolidated with a summary on top.
 */
export interface FailureRecord extends Diagnosis {
  session: string;
  project: string;
  test: string;
  file: string;
  retry: number;
  status?: string;
  pageUrl?: string;
  error: string;
  recordedAt: string;
  artifacts: { trace?: string; dom?: string; playwrightTrace: string };
}

/**
 * The error text alone cannot tell "never rendered" from "rendered but hidden": both end in a
 * locator timeout. The trace can: if a locator quoted in the error exists in the DOM, the failure
 * is re-classified as ELEMENT_NOT_ACTIONABLE, with the measured reasons in the title.
 */
export function refineWithTrace(diagnosis: Diagnosis, trace: FailureTrace | undefined): Diagnosis {
  if (diagnosis.category !== 'ELEMENT_NOT_FOUND' || !trace) return diagnosis;
  const present = trace.locatorsInError.find((probe) => probe.count > 0 && probe.visibleToPlaywright === false);
  if (!present) return diagnosis;

  const sample = present.samples[0];
  const reasons = [...(sample?.hiddenReasons ?? []), ...(sample?.coveredBy ? [`covered by ${sample.coveredBy}`] : [])];
  return {
    category: 'ELEMENT_NOT_ACTIONABLE',
    title: `Element is in the DOM but hidden: ${present.expression}${reasons.length ? ` (${reasons.join('; ')})` : ''}`,
    recommendedAction:
      'The selector is right; the state is not. Find what should have revealed it (menu, tab, scroll) and assert that state before acting.',
  };
}

/** DOM snapshots smaller than this are usually a blank/error page, not the real screen. */
const MIN_DOM_BYTES = 5 * 1024;

const writeFile = (file: string, content: string) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content, 'utf8');
};

export function formatRecord(record: FailureRecord): string {
  return [
    `[${record.category}] ${record.title}`,
    `Test:     ${record.test}`,
    `Project:  ${record.project} · retry ${record.retry} · ${record.status}`,
    `File:     ${record.file}`,
    record.pageUrl ? `URL:      ${record.pageUrl}` : undefined,
    `Action:   ${record.recommendedAction}`,
    record.artifacts.trace ? `Trace:    ${record.artifacts.trace}` : undefined,
    record.artifacts.dom ? `DOM:      ${record.artifacts.dom}` : undefined,
    `Replay:   ${record.artifacts.playwrightTrace}`,
    '',
    record.error,
  ]
    .filter((line) => line !== undefined)
    .join('\n');
}

interface UiContext {
  page: Page;
  recorder: FailureTraceRecorder;
}

/**
 * Records every artifact of a failed test. Does nothing when the test ended as expected,
 * so a green run leaves no residue (same contract as `limparLogsFalha` in the Cypress suite).
 */
export async function recordFailure(testInfo: TestInfo, ui?: UiContext): Promise<FailureRecord | undefined> {
  if (!hasFailed(testInfo)) return undefined;

  const session = sessionLabel();
  // repeatEachIndex keeps `--repeat-each` runs (flakiness hunts) from overwriting each other.
  const repeat = testInfo.repeatEachIndex > 0 ? `-x${testInfo.repeatEachIndex}` : '';
  const slug = `${slugify(testInfo.titlePath.slice(1).join(' '))}-${testInfo.project.name}${repeat}-r${testInfo.retry}`;

  // The trace is collected first: it can refine the category the error text suggests.
  const trace = ui ? await ui.recorder.collect(testInfo, session) : undefined;
  const diagnosis = refineWithTrace(classifyFailure(failureMessage(testInfo)), trace);

  testInfo.annotations.push({ type: 'failure-category', description: `${diagnosis.category}: ${diagnosis.title}` });

  const record: FailureRecord = {
    ...diagnosis,
    session,
    project: testInfo.project.name,
    test: testInfo.titlePath.slice(1).join(' › '),
    file: path.relative(process.cwd(), testInfo.file),
    retry: testInfo.retry,
    status: testInfo.status,
    error: maskSecrets(failureMessage(testInfo)).slice(0, 4000),
    recordedAt: new Date().toISOString(),
    artifacts: { playwrightTrace: `npx playwright show-trace "${testInfo.outputPath('trace.zip')}"` },
  };

  let dom: string | undefined;

  if (ui && trace) {
    record.pageUrl = ui.page.isClosed() ? undefined : ui.page.url();
    if (!ui.page.isClosed()) {
      dom = await ui.page.content().then(sanitizeHtml).catch(() => undefined);
    }

    const tracePath = path.join(traceDir(session), `${slug}.json`);
    writeFile(tracePath, JSON.stringify(trace, null, 2));
    writeFile(path.join(REPORTS_DIR, 'trace', 'last.json'), JSON.stringify(trace, null, 2));
    record.artifacts.trace = tracePath;

    if (dom) {
      const domPath = path.join(failuresDir(session), 'last-failure-dom.html');
      writeFile(domPath, dom);
      record.artifacts.dom = domPath;
    }
  }

  let log = formatRecord(record);
  if (ui && (!dom || Buffer.byteLength(dom) < MIN_DOM_BYTES)) {
    log +=
      '\n\n⚠️ SANITY WARNING: last-failure-dom.html is missing or smaller than 5 KB — probably a blank or error page, ' +
      'not the real screen at the failure. Do not diagnose UI from it; read the trace instead.';
  }

  const dir = failuresDir(session);
  writeFile(path.join(dir, 'entries', `${slug}.json`), JSON.stringify(record, null, 2));
  writeFile(path.join(dir, 'last-failure.json'), JSON.stringify(record, null, 2));
  writeFile(path.join(dir, 'last-failure.log'), log);

  await testInfo.attach('failure-diagnosis.json', { body: JSON.stringify(record, null, 2), contentType: 'application/json' });
  if (trace) {
    await testInfo.attach('failure-trace.json', { body: JSON.stringify(trace, null, 2), contentType: 'application/json' });
  }
  if (dom) {
    await testInfo.attach('dom-snapshot.html', { body: dom, contentType: 'text/html' });
  }

  return record;
}
