import path from 'node:path';

/**
 * Session label used to namespace diagnostic artifacts, so two runs on the same
 * machine (two terminals, two agents) never overwrite each other's
 * `last-failure.*` files. Port of `SESSION_LABEL` from cypress-enterprise-suite.
 *
 * Resolved once in the runner process (`playwright.config.ts`) and inherited by
 * every worker through `process.env`.
 */
export function resolveSessionLabel(): string {
  const raw = process.env.SESSION_LABEL?.trim() || `session-pid-${process.pid}`;
  return raw.replace(/[^a-zA-Z0-9_-]/g, '-');
}

export function sessionLabel(): string {
  return process.env.SESSION_LABEL ?? 'no-label';
}

export const REPORTS_DIR = 'reports';
export const AUTH_DIR = path.join('playwright', '.auth');

/**
 * Where the setup project stores the `standard_user` session, namespaced like the reports:
 * the teardown project deletes only its own label, so a parallel session keeps its state.
 */
export function authStateFile(label = sessionLabel()): string {
  return path.join(AUTH_DIR, label, 'standard_user.json');
}

export function failuresDir(label = sessionLabel()): string {
  return path.join(REPORTS_DIR, 'failures', label);
}

export function traceDir(label = sessionLabel()): string {
  return path.join(REPORTS_DIR, 'trace', label);
}

export function snapshotsDir(): string {
  return path.join(REPORTS_DIR, 'snapshots');
}

/** File-system-safe slug for a test title or identifier. */
export function slugify(text: string, max = 80): string {
  return text
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, max);
}

export function timestamp(): string {
  return new Date().toISOString().replace(/[:.]/g, '-');
}
