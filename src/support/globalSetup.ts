import fs from 'node:fs';
import { failuresDir, traceDir } from './session';

/**
 * Cleans only this session's diagnostic namespace before the run, so a fully green
 * run leaves no stale failure files behind, while another session's files are untouched.
 */
export default function globalSetup(): void {
  for (const dir of [failuresDir(), traceDir()]) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
