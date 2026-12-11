/**
 * npm run scan:elements — the live SauceDemo bundle vs the Page Objects' `data-test` ids (P2-03).
 *
 * Downloads today's bundle (its hashed name is read from the home page), inventories every id it can
 * render and checks each id the Page Objects use. Exit 1 when a Page Object id is gone (that locator
 * will fail); ids no Page Object uses are only listed. Report: reports/discovery/elements.{json,md}.
 */
import { appendFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { env } from '../src/config/env.ts';
import { compareTestIds, extractBundleTestIds, extractPageObjectTestIds } from '../src/support/discovery/elements.ts';

const home = await (await fetch(env.BASE_URL)).text();
const bundlePath = home.match(/\/assets\/index-[\w-]+\.js/)?.[0];
if (!bundlePath) throw new Error(`No /assets/index-*.js bundle referenced by ${env.BASE_URL}`);
const source = await (await fetch(new URL(bundlePath, env.BASE_URL))).text();

const pageFiles = readdirSync('src/pages')
  .filter((name) => name.endsWith('.ts'))
  .map((name) => ({ path: `src/pages/${name}`, text: readFileSync(join('src/pages', name), 'utf8') }));

const bundle = extractBundleTestIds(source);
const pageObjects = extractPageObjectTestIds(pageFiles);
const report = compareTestIds(bundle, source, pageObjects);

const markdown = [
  `## scan:elements — ${bundlePath}`,
  '',
  `- Bundle ids: ${bundle.exact.length} exact + ${bundle.templates.length} templates`,
  `- Page Object ids: ${pageObjects.length}, missing from the bundle: **${report.missing.length}**`,
  ...report.missing.map((entry) => `  - \`${entry.id}\` (${entry.file})`),
  `- Bundle ids no Page Object uses (${report.unused.length}): ${report.unused.map((id) => `\`${id}\``).join(', ')}`,
  '',
].join('\n');

mkdirSync('reports/discovery', { recursive: true });
writeFileSync('reports/discovery/elements.json', `${JSON.stringify({ bundle: bundlePath, ...bundle, pageObjects, ...report }, null, 2)}\n`);
writeFileSync('reports/discovery/elements.md', markdown);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, markdown);
console.log(markdown);
if (report.missing.length > 0) process.exitCode = 1;
