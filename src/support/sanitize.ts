import { env } from '../config/env';

/** Secrets that must never reach a report, trace or snapshot. */
export function knownSecrets(): string[] {
  return [env.SAUCE_PASSWORD].filter(Boolean);
}

/** Replaces every known secret with `***`. */
export function maskSecrets(text: string, secrets: readonly string[] = knownSecrets()): string {
  return secrets.filter(Boolean).reduce((masked, secret) => masked.split(secret).join('***'), text);
}

/**
 * Sanitizes an HTML snapshot: masks known secrets and blanks the `value`
 * attribute of password inputs, whatever was typed into them.
 */
export function sanitizeHtml(html: string): string {
  const withoutPasswords = html.replace(
    /(<input\b[^>]*type=["']?password["']?[^>]*\bvalue=)(["'])[^"']*\2/gi,
    '$1$2***$2',
  );
  return maskSecrets(withoutPasswords);
}
