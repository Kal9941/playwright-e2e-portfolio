import fs from 'node:fs';
import path from 'node:path';
import type { Locator, Page, TestInfo } from '@playwright/test';
import { probeElement, type ElementProbe } from './domProbe';
import { sanitizeHtml } from './sanitize';
import { slugify, snapshotsDir, timestamp } from './session';

/**
 * Inspection helpers — port of `cy.inspecionarElemento`, `cy.salvarSnapshotDom`
 * and `cy.salvarHtml` from cypress-enterprise-suite `commands.js`.
 *
 * Use them while writing or debugging a test to discover selectors and element
 * state without opening DevTools or forcing an artificial failure. They are
 * diagnostic tools: never leave a call in a committed spec (`.agents/AGENTS.md` [R-TOOLS]).
 * Injected into UI tests as the `inspector` fixture.
 */
export interface Inspection extends ElementProbe {
  expression: string;
  matches: number;
  visibleToPlaywright: boolean;
  enabledToPlaywright: boolean;
  editableToPlaywright: boolean;
}

export class Inspector {
  constructor(
    private readonly page: Page,
    private readonly testInfo: TestInfo,
  ) {}

  private get testIdAttribute(): string {
    return String(this.testInfo.project.use.testIdAttribute ?? 'data-testid');
  }

  /**
   * Prints a table with data-test, role, aria-*, real size, computed visibility,
   * the reasons it is hidden, what covers it and Playwright's own verdicts.
   * The full result is also attached to the test report as `inspect-<label>.json`.
   */
  async element(locator: Locator, label = 'element'): Promise<Inspection> {
    const target = locator.first();
    const matches = await locator.count();
    if (matches === 0) {
      throw new Error(`inspector.element: ${locator} matched no element`);
    }

    const inspection: Inspection = {
      expression: String(locator),
      matches,
      visibleToPlaywright: await target.isVisible(),
      enabledToPlaywright: await target.isEnabled(),
      editableToPlaywright: await target.isEditable().catch(() => false),
      ...(await target.evaluate(probeElement, this.testIdAttribute)),
    };

    const { attributes, html, ...summary } = inspection;
    console.log(`\n🔎 INSPECT ${label} — ${inspection.expression}`);
    console.table(
      Object.fromEntries(
        Object.entries({ ...summary, attributes: JSON.stringify(attributes) }).map(([key, value]) => [
          key,
          typeof value === 'object' ? JSON.stringify(value) : value,
        ]),
      ),
    );

    await this.testInfo.attach(`inspect-${slugify(label)}.json`, {
      body: JSON.stringify(inspection, null, 2),
      contentType: 'application/json',
    });
    return inspection;
  }

  /** Saves the full, sanitized document to `reports/snapshots/snapshot_<ts>_<id>.html`. */
  async snapshot(id = 'full-page'): Promise<string> {
    return this.save(`snapshot_${timestamp()}_${slugify(id)}.html`, await this.page.content());
  }

  /** Saves only the outerHTML of one component (modal, drawer, form) to `reports/snapshots/element_<ts>_<id>.html`. */
  async html(locator: Locator, id = 'component'): Promise<string> {
    const outerHtml = await locator.first().evaluate((el) => el.outerHTML);
    return this.save(`element_${timestamp()}_${slugify(id)}.html`, outerHtml);
  }

  private save(fileName: string, html: string): string {
    const file = path.join(snapshotsDir(), fileName);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, sanitizeHtml(html), 'utf8');
    console.log(`📸 SNAPSHOT saved: ${file}`);
    return file;
  }
}
