/**
 * npm run mocks:record — refreshes the mock-mode fixture from the real API (`AGENTS.md` [R-MOCK]).
 *
 * Fetches the real `GET /users`, validates it with the same strict contract the specs use,
 * and rewrites `src/api/mocks/users.json`. A contract violation aborts without touching the
 * file: the mock must never learn a shape the specs would reject. Review the diff before committing.
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { env } from '../src/config/env.ts';
import { UserListSchema } from '../src/api/schemas.ts';
import { assertContract } from '../src/support/contract.ts';

const target = fileURLToPath(new URL('../src/api/mocks/users.json', import.meta.url));
const url = `${env.API_URL}/users`;

const response = await fetch(url, { headers: { Accept: 'application/json' } });
if (response.status !== 200) {
  throw new Error(`GET ${url} answered ${response.status}; fixture left untouched`);
}

const users = assertContract(UserListSchema, await response.json(), 'GET /users');
writeFileSync(target, `${JSON.stringify(users, null, 2)}\n`);
console.log(`Recorded ${users.length} users from ${url} into src/api/mocks/users.json`);
