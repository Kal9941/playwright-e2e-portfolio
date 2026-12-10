import fs from 'node:fs';
import path from 'node:path';
import { formatRecord, type FailureRecord } from './failureArtifacts';
import { failuresDir } from './session';

/**
 * Consolidates the per-test failure records of this session into
 * `failures.json` and `failures.log`, with a category summary on top.
 * Workers run in parallel, so they never write these two files directly.
 */
export default function globalTeardown(): void {
  const dir = failuresDir();
  const entriesDir = path.join(dir, 'entries');
  if (!fs.existsSync(entriesDir)) return;

  const records: FailureRecord[] = fs
    .readdirSync(entriesDir)
    .filter((file) => file.endsWith('.json'))
    .map((file) => JSON.parse(fs.readFileSync(path.join(entriesDir, file), 'utf8')) as FailureRecord)
    .sort((a, b) => a.recordedAt.localeCompare(b.recordedAt));

  if (records.length === 0) return;

  const byCategory = records.reduce<Record<string, number>>((acc, { category }) => {
    acc[category] = (acc[category] ?? 0) + 1;
    return acc;
  }, {});

  const summary = [
    `FAILURE SUMMARY · session ${records[0]?.session} · ${records.length} failure(s)`,
    ...Object.entries(byCategory)
      .sort(([, a], [, b]) => b - a)
      .map(([category, count]) => `  ${String(count).padStart(3)} × ${category}`),
    '',
    ...records.map((record) => `  - [${record.category}] ${record.project} · ${record.test} (retry ${record.retry})`),
  ].join('\n');

  const separator = `\n\n${'─'.repeat(100)}\n\n`;
  fs.writeFileSync(path.join(dir, 'failures.json'), JSON.stringify(records, null, 2), 'utf8');
  fs.writeFileSync(path.join(dir, 'failures.log'), summary + separator + records.map(formatRecord).join(separator), 'utf8');
}
