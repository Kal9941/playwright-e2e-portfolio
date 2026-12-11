/**
 * npm run schema:drift — the live JSONPlaceholder `/users` endpoints vs the strict Zod contracts (P2-03).
 *
 * Calls each endpoint the specs use (same status and schema per route as `tests/api/users.spec.ts`) and
 * collects every mismatch instead of stopping at the first, so one scheduled run shows the whole drift.
 * Exit 1 on any drift. Report: reports/discovery/schema-drift.md (and the CI step summary).
 */
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import type { z } from 'zod';
import { EmptyObjectSchema, MutatedUserSchema, UserListSchema, UserSchema } from '../src/api/schemas.ts';
import { env } from '../src/config/env.ts';
import { buildUserPayload } from '../src/data/factories.ts';
import { assertContract } from '../src/support/contract.ts';

interface Check {
  label: string;
  method: string;
  path: string;
  status: number;
  schema: z.ZodType;
  body?: unknown;
}

const payload = buildUserPayload();
const checks: Check[] = [
  { label: 'GET /users', method: 'GET', path: '/users', status: 200, schema: UserListSchema },
  { label: 'GET /users/:id', method: 'GET', path: '/users/1', status: 200, schema: UserSchema },
  { label: 'GET /users/:id (not found)', method: 'GET', path: '/users/999999', status: 404, schema: EmptyObjectSchema },
  { label: 'POST /users', method: 'POST', path: '/users', status: 201, schema: MutatedUserSchema, body: payload },
  { label: 'PUT /users/:id', method: 'PUT', path: '/users/1', status: 200, schema: MutatedUserSchema, body: payload },
  { label: 'PATCH /users/:id', method: 'PATCH', path: '/users/1', status: 200, schema: UserSchema, body: { name: payload.name } },
  { label: 'DELETE /users/:id', method: 'DELETE', path: '/users/1', status: 200, schema: EmptyObjectSchema },
];

const rows: string[] = [];
let drift = 0;
for (const check of checks) {
  const response = await fetch(`${env.API_URL}${check.path}`, {
    method: check.method,
    headers: { Accept: 'application/json', ...(check.body ? { 'Content-Type': 'application/json' } : {}) },
    body: check.body ? JSON.stringify(check.body) : undefined,
  });
  const problems: string[] = [];
  if (response.status !== check.status) problems.push(`status ${response.status}, expected ${check.status}`);
  try {
    assertContract(check.schema, await response.json(), check.label);
  } catch (error) {
    problems.push((error as Error).message.split('\n').slice(0, 6).join(' / '));
  }
  drift += problems.length > 0 ? 1 : 0;
  rows.push(`| ${check.label} | ${problems.length === 0 ? 'ok' : `**drift**: ${problems.join('; ').replaceAll('|', '\\|')}`} |`);
}

const markdown = [`## schema:drift — ${env.API_URL}`, '', '| Route | Result |', '| :--- | :--- |', ...rows, ''].join('\n');
mkdirSync('reports/discovery', { recursive: true });
writeFileSync('reports/discovery/schema-drift.md', markdown);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, markdown);
console.log(markdown);
if (drift > 0) process.exitCode = 1;
