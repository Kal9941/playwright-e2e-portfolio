/**
 * `scan:elements` logic (P2-03): the `data-test` ids the live SauceDemo bundle can render vs the ids the
 * Page Objects use. Pure functions, no I/O (unit-tested); self-contained so Node scripts import it directly.
 *
 * The bundle sets ids two ways (measured 2026-12-11): `"data-test":\`x\`` on plain elements and
 * `testId:\`x\`` on its Button/Input components, both as template literals (`item-${i}-title-link`).
 * Some ids are composed elsewhere (`add-to-cart` + slug inside a component), so a Page Object template
 * also counts as found when its prefix (without the trailing dash) is a string literal of the bundle.
 */

export interface TemplateId {
  prefix: string;
  suffix: string;
}

export interface BundleTestIds {
  exact: string[];
  templates: TemplateId[];
}

export interface PageObjectTestId {
  id: string;
  file: string;
  template: TemplateId | null;
}

export interface ElementsReport {
  /** Page Object ids the bundle no longer renders: a locator that will fail. */
  missing: PageObjectTestId[];
  /** Exact bundle ids no Page Object uses: candidates for coverage. */
  unused: string[];
}

const BUNDLE_ID = /(?:"data-test":|testId:)`([^`]*)`/g;
const PAGE_OBJECT_ID = /(?:byTestId|getByTestId)\((?:'([^']+)'|`([^`]+)`)/g;

const splitTemplate = (raw: string): TemplateId | null => {
  const first = raw.indexOf('${');
  if (first === -1) return null;
  const lastClose = raw.lastIndexOf('}');
  return { prefix: raw.slice(0, first), suffix: raw.slice(lastClose + 1) };
};

/** Reads every `data-test` id of the bundle: exact ids and templates (prefix + suffix), sorted, unique. */
export function extractBundleTestIds(source: string): BundleTestIds {
  const exact = new Set<string>();
  const templates = new Map<string, TemplateId>();
  for (const match of source.matchAll(BUNDLE_ID)) {
    const raw = match[1]!;
    const template = splitTemplate(raw);
    if (!template) exact.add(raw);
    // A template whose expression holds a backtick (`.replace(/\s+/g,`-`)`) is cut at that backtick:
    // the prefix stays right, the suffix is unknown and kept empty.
    else if (template.prefix) templates.set(`${template.prefix}|${template.suffix}`, raw.includes('}') ? template : { ...template, suffix: '' });
  }
  return {
    exact: [...exact].sort(),
    templates: [...templates.values()].sort((a, b) => a.prefix.localeCompare(b.prefix)),
  };
}

/** Reads the `byTestId(...)` / `getByTestId(...)` ids of Page Object sources, in file order. */
export function extractPageObjectTestIds(files: { path: string; text: string }[]): PageObjectTestId[] {
  return files.flatMap(({ path, text }) =>
    [...text.matchAll(PAGE_OBJECT_ID)].map((match) => {
      const id = (match[1] ?? match[2])!;
      return { id, file: path, template: splitTemplate(id) };
    }),
  );
}

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Cross-checks Page Object ids against the bundle. */
export function compareTestIds(bundle: BundleTestIds, source: string, pageObjects: PageObjectTestId[]): ElementsReport {
  const isFound = (entry: PageObjectTestId): boolean => {
    if (!entry.template) {
      return (
        bundle.exact.includes(entry.id) ||
        bundle.templates.some((t) => entry.id.startsWith(t.prefix) && entry.id.endsWith(t.suffix))
      );
    }
    const { prefix, suffix } = entry.template;
    if (bundle.templates.some((t) => t.prefix === prefix && (t.suffix === suffix || t.suffix === ''))) return true;
    if (bundle.exact.some((id) => id.startsWith(prefix) && id.endsWith(suffix))) return true;
    const literal = prefix.replace(/-$/, '');
    return literal.length > 0 && source.includes(`\`${literal}\``);
  };

  const patterns = pageObjects.map((entry) =>
    entry.template
      ? new RegExp(`^${escape(entry.template.prefix)}.+${escape(entry.template.suffix)}$`)
      : new RegExp(`^${escape(entry.id)}$`),
  );

  return {
    missing: pageObjects.filter((entry) => !isFound(entry)),
    unused: bundle.exact.filter((id) => !patterns.some((pattern) => pattern.test(id))),
  };
}
