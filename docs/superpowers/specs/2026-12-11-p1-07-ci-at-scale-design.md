# P1-07 · CI at scale — design (short)

> 2026-12-11 · v3 phase F1 (last item) · backlog body: `.agents/ROADMAP.md` §5 P1-07.

## Intent
Show Playwright's CI-scale features in the real pipeline: sharding, `blob` + `merge-reports`
into one report, a PR fast gate with `--only-changed`, and a custom reporter writing a Markdown
summary. The suite is small (28 UI tests per browser), so this is about exercising the features
correctly, not about saving minutes.

## Goals
- **One report for the whole pipeline** (operator decision): every test job (UI, API, API mock,
  BDD) emits a blob; one `merge` job produces a single HTML + JUnit and one step summary.
- UI matrix: **2 shards per browser** (operator decision) → 6 UI jobs, browser kept in the job name.
- Custom summary reporter: counts (passed / failed / flaky / skipped), per-project totals and
  failure categories read from the `failure-category` annotation (classifier, `AGENTS.md` §5).
- PR fast gate: `--only-changed=origin/main` on Chromium before the full matrix.

## Non-goals / anti-goals
- No change to tests, fixtures or the failure pipeline; local runs keep `list` + HTML + JUnit.
- Not a failure if the gate rarely runs: commits go straight to `main` (`AGENTS.md` §6.3), the
  gate exists for PRs.
- Anti-goal: nine partial summaries, or a merge that silently drops a job's results.

## Approaches
1. **Chosen — env-driven reporter + `merge.config.ts`.** `playwright.config.ts` switches to
   `blob` when CI asks for it, with a per-job file name; a merge-only config holds the HTML,
   JUnit and summary reporters, so the summary runs once over the merged data.
2. Dropped — merge JUnit files with an own script: reimplements `merge-reports`, which is the
   feature to show.
3. Dropped — summary reporter in every job: nine summaries, against the single-report decision.

## Design
- **`playwright.config.ts`:** when `BLOB_REPORT` (job name, e.g. `ui-webkit-2`) is set, the
  reporter list is `[['github'], ['blob', { outputDir: 'reports/blob', fileName: '<name>.zip' }]]`;
  otherwise unchanged. Unique names stop shards of different browsers from overwriting each
  other (default name is `report-<shard>.zip`). First build step: confirm the option names on
  Playwright 1.65 (`outputDir`, `fileName`).
- **`merge.config.ts`:** `testDir` matching the main config, reporters `html` (`reports/html`),
  `junit` (`reports/junit/results.xml`), and `./src/support/reporters/summaryReporter.ts`.
- **`src/support/reporters/summaryReporter.ts`:** a `Reporter` collecting final outcomes per test
  (`test.outcome()`: expected / unexpected / flaky / skipped) and the `failure-category`
  annotation; on `onEnd` writes Markdown to `GITHUB_STEP_SUMMARY` when set, else to stdout.
  Markdown is built by a pure function (`renderSummary`) with a unit test in `tests/unit/`.
- **Workflow (`.github/workflows/playwright.yml`):**
  - `changed` job, `if: github.event_name == 'pull_request'`, checkout with `fetch-depth: 0`,
    `npx playwright test --project=chromium --only-changed=origin/main`.
  - `ui` matrix `browser × shard [1/2, 2/2]`, `--shard=${{ matrix.shard }}`.
  - Test jobs `needs: [quality-gates, changed]` with `if: ${{ !failure() && !cancelled() }}`
    (a skipped `changed` on push must not skip them).
  - Each test job uploads `reports/blob/` as `blob-<name>`; on failure only, also
    `reports/failures/` + `reports/trace/` (the `[F-FAIL]` evidence). The full `reports/` upload
    per job goes away: blobs carry traces and attachments into the merged HTML.
  - `merge` job, `needs` every test job, `if: ${{ !cancelled() }}`: download `blob-*` with
    `merge-multiple: true`, `npx playwright merge-reports --config merge.config.ts reports/blob`,
    upload `report-merged` (HTML + JUnit).

## Left to the builder
- Exact summary layout (tables vs. lists), as long as counts, per-project totals and categories
  are there.
- Whether the BDD job needs `bddgen` before merge (expected: no, the blob holds results only).

## Validation
- Local: `npm run test:unit` (new unit test), `npm run typecheck`, `npm run docs:lint`; a local
  blob → merge round trip on two projects with `BLOB_REPORT` set.
- CI: green run with one merged report and one step summary; one throwaway PR to see the gate.
- Docs `[R-SYNC]`: counts (+ unit tests), `AGENTS.md` §1.8 CI layout, §5 reporters, README.
