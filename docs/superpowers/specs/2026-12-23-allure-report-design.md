# Allure report on GitHub Pages — design (short)

> 2026-12-23 · operator request · approved by the operator (approach A).

## Intent
A public, browsable report of the last `main` run, with the same look and trend chart as
`pytest-wallet-api-suite` and `appium-save-the-stickman`.

## Goals
- Every `main` push publishes the merged results to `https://kal9941.github.io/playwright-e2e-suite/`,
  failures included: the report shows what happened.
- The trend history survives from one publication to the next.
- Pull requests build the report (artifact only), so a broken build is seen before the merge.

## Non-goals / anti-goals
- HTML, JUnit and the step summary stay as they are; the test jobs do not change.
- The 41 unit tests stay out: they write no blob.
- Anti-goals: a partial run that looks complete; write permission outside the publish job.

## Approaches
1. **Chosen (A) — Allure 2 + `gh-pages`.** `allure-playwright` in `merge.config.ts` turns the blobs
   into Allure results. Same generation as the other two repositories.
2. Not chosen (B) — Allure 3: current and Java-free, but a different look.
3. Not chosen (C) — official Pages deployment: no branch, but the history needs another home.

## How
- `scripts/allure-report.sh` (`merge` job): brings `history/` from `gh-pages`, writes run data
  (missing jobs included) and generates `reports/allure-report` with a pinned `allure-commandline`.
- `scripts/publish-allure.sh` (`publish-allure` job, `main` pushes only, `contents: write`): replaces
  `gh-pages` with a single commit, so the branch does not grow. Plain `git`, no third-party action.
- Pages serves the `gh-pages` root; enabled once, after the first publication.

## Measured
Blobs of run 51234842207: 330 results (306 tests + 24 setup/cleanup), 6.6 MB, ~10 s to generate.
