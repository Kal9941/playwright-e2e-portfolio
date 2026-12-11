/**
 * npm run audit:routes — static check that every `UsersApi` endpoint method is called by an API spec or a
 * BDD step (P2-03). Exit 1 when a method has no caller: an API route nobody tests. Runs in the quality gates.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { auditApiRoutes } from '../src/support/discovery/routes.ts';

const readTree = (dir: string): { path: string; text: string }[] =>
  readdirSync(dir, { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.ts'))
    .map((entry) => {
      const path = join(entry.parentPath, entry.name).replaceAll('\\', '/');
      return { path, text: readFileSync(path, 'utf8') };
    });

const audit = auditApiRoutes(readFileSync('src/api/UsersApi.ts', 'utf8'), [
  ...readTree('tests/api'),
  ...readTree('features/steps'),
]);

for (const { method, route, files } of audit) {
  console.log(`${files.length > 0 ? 'ok  ' : 'MISS'} ${route.padEnd(22)} usersApi.${method}()  ${files.join(', ') || '— no caller'}`);
}
const untested = audit.filter((entry) => entry.files.length === 0);
if (audit.length === 0) {
  console.error('No @step endpoint method found in src/api/UsersApi.ts: the audit pattern no longer matches.');
  process.exitCode = 1;
} else if (untested.length > 0) {
  console.error(`${untested.length} UsersApi method(s) without a test: ${untested.map((entry) => entry.method).join(', ')}`);
  process.exitCode = 1;
}
