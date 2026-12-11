import fs from 'node:fs';
import path from 'node:path';
// The API entry point on purpose: its auto fixture needs no page, so cleaning up starts no browser.
import { expect, test as teardown } from '../../src/fixtures/api';
import { authStateFile } from '../../src/support/session';

/**
 * Teardown of the `setup` project: runs once every project that depends on `setup` has finished,
 * and removes this session's stored login (it holds a session cookie). Other labels are untouched,
 * so a parallel session keeps its state.
 */
teardown('remove the stored session of this run', async () => {
  const sessionDir = path.dirname(authStateFile());

  fs.rmSync(sessionDir, { recursive: true, force: true });

  expect(fs.existsSync(sessionDir), `${sessionDir} must be gone`).toBe(false);
});
