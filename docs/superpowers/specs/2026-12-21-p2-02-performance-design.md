# P2-02 · Performance — design

> 2026-12-21 · v3 phase F5 (first item) · backlog body: `.agents/ROADMAP.md` §5 P2-02.

## Intent
Add the one layer the portfolio still lacks: performance. Two halves, both on the real public
targets: (1) API load with k6 on JSONPlaceholder, ported from `qa-cypress-portfolio`; (2) browser-side
metrics on SauceDemo with Playwright (Performance API + Chromium CDP throttling), asserted against a
measured budget. As in all of v3, the metrics live inside real-domain journeys (login → inventory →
checkout), never in an isolated showcase spec.

## Goals
- k6 load script running as its own CI job, results visible in the job's step summary.
- Playwright tests that read navigation/paint timings and **fail** when a journey exceeds its budget.
- Network and CPU throttling via CDP on the smoke journey, still within a (separate) budget.
- Proof that the budget assertion can fail (`[R-AFP]`), using the measured `performance_glitch_user` defect.

## Non-goals
- No load on SauceDemo (static site behind a CDN; load-testing someone else's frontend proves nothing about our code).
- No cross-browser throttling: CDP is Chromium only, and the `perf` project is Chromium only.
- No Lighthouse, no web-vitals library, no trend storage/dashboards.
- No release `v3.0.0` here: that waits for P2-04 (closes F5).

## Anti-goals (would be a failure even if it "works")
- A budget invented or copied from the issue text instead of measured (`[R-REAL]`).
- A budget so tight that CI turns red from runner/network noise with no defect.
- A budget so loose it can never fail (`[R-AFP]`): the glitch-user proof must stay red-capable.
- The k6 job turning the CI red because of a breached threshold (operator decision: warning only).
- The k6 job staying green when it did not really run (broken install, script error, target down).

## Constraints
- Both targets are third-party public services: latency depends on the GitHub runner's network.
- `[R-REAL]`: measure locally (k6 v2.1.0 is installed; Chromium) **and** on CI before fixing numbers.
- `[R-POM]`: no `page.evaluate`/CDP calls in specs; they live in a support module injected by fixture.
- `[R-TIMELESS]`: no fixed record; budgets are about the flow, not about data.
- `@step()` on every new async action; a new matcher keeps the classifier message pattern and gets a unit test.
- Persona is a worker option: a spec using `performanceGlitch` sets it at the top of its own file.

## Decisions (operator, 2026-12-21)
1. **k6 job:** own CI job, **non-blocking** (`continue-on-error: true`); a breached threshold shows as a
   warning in the job summary, never as a red CI.
2. **Playwright budgets:** **measured + margin, asserted.** Measure N runs locally and on CI, fix the
   budget well above the worst observed case, assert for real.
3. **Structure — approach B:** dedicated Playwright project `perf` (Chromium, 1 worker, no retries,
   reuses the `setup` session) with its **own blocking CI job**.
4. **New intent tag `@perf`** (approved under `[R-POM]`) + npm script `test:perf`.
5. **`.only` vs CI measurement:** validate locally first (tests with `.only`, provisional budgets);
   after the operator's "validated" the `.only` goes, a feature branch runs on CI in measure mode
   (≥ 3 runs), and only then the final numbers land in `perfBudgets.ts` in a second push. Two push cycles.
6. **k6 failure tolerance:** only a breached threshold (k6 exit code 99) becomes a `::warning` + a
   summary line, with the `load` check **green**; a broken install, script error or unreachable target
   (any other non-zero exit) stays **red**. No job-level `continue-on-error`: the tolerance lives in the
   run step, so the delegated merge rule ("all CI jobs green") needs no exception.

## Approaches considered
| | Approach | Trade-off | Verdict |
|---|---|---|---|
| A | Perf spec inside the existing `chromium` project | least config; measures while 2 workers × 2 shards share the CPU → noisy timings, very wide margin needed | rejected |
| **B** | **Dedicated `perf` project + CI job, 1 worker** | one more project/job/blob; isolated measurement → budget from CI measurement is stable enough to assert | **chosen** |
| C | Timing assertions embedded in existing `@smoke` tests | no new spec; mixes functional and timing failures; CDP absent on Firefox/WebKit | rejected |

## Design

### k6 (API load)
- `performance/user_api_load.js` — port of the source script: `GET /users`, stages 5 s → 5 VUs,
  10 s steady, 5 s down; thresholds `http_req_failed rate<0.01`, `http_req_duration p(95)<500`;
  checks status 200 and non-empty array; `sleep(1)` pacing. Comments in English (`[R-LANG]`).
  Base URL from `__ENV.API_URL` with the JSONPlaceholder default (same default as `src/config/env.ts`).
- `handleSummary` writes a Markdown table (p50/p95/max, error rate, checks, threshold pass/fail) to
  stdout and to `$GITHUB_STEP_SUMMARY` when set.
- npm script `perf:load` → `k6 run performance/user_api_load.js`.
- CI job `load` in `playwright.yml`: `needs: quality-gates`, installs k6 with the official Grafana setup
  action (pinned major), runs `perf:load` in a step that maps exit 99 to `::warning` + exit 0 and passes
  any other non-zero exit through (decision 6). Not a Playwright blob: **not** in
  `EXPECTED_BLOBS`, not a dependency of `merge`.
- The k6 script is **not** counted in the canonical Playwright test count; it is listed separately in
  `PROJECT_CONTEXT.md` §1/§2 and the README.

### Playwright (browser metrics)
- `src/support/performance.ts`
  - `PerfProbe(page)`:
    - `@step() navigation(): Promise<NavigationMetrics>` — from `PerformanceNavigationTiming`
      (TTFB, DOMContentLoaded, load) and paint entries (FCP), plus LCP via a buffered
      `PerformanceObserver` (`largest-contentful-paint`).
    - `@step() longTasks(): Promise<number[]>` — durations of `longtask` entries (buffered observer
      registered with `addInitScript` before navigation, since `longtask` is not buffered by default).
    - `@step() throttle(profile)` — `context.newCDPSession(page)`, `Network.emulateNetworkConditions`
      and `Emulation.setCPUThrottlingRate`; named profiles in `src/data/perfBudgets.ts`.
  - SPA note: SauceDemo navigates in-app after login; journey timing across in-app steps is measured with
    `performance.mark/measure` around the Page Object actions (or wall clock from the step), the builder
    decides after measuring which is stable.
- `src/data/perfBudgets.ts` — `PERF_BUDGETS` (per journey/metric, ms) and `THROTTLE_PROFILES`, each value
  with a comment citing the measurement (date, N, local and CI max, margin rule). Changed only from a new
  measurement, like `a11yBaseline.ts`.
- `src/support/matchers.ts` — `toBeWithinBudget(budgetMs, label)`: passes when value ≤ budget; failure
  message names the label, value and budget in the ASSERTION_MISMATCH pattern; works with `.not`.
  Unit test in `tests/unit/matchers.spec.ts` (pass, failure message, `.not`).
- Fixture `perf` (`PerfProbe`) in `src/fixtures/ui.ts`.
- `playwright.config.ts` — project `perf`: `testDir: './tests/perf'`, `Desktop Chrome`,
  `dependencies: ['setup']`, `storageState: AUTH_STATE_FILE`, `workers: 1`, `retries: 0`,
  `fullyParallel: false`. `tests/perf/` is outside `tests/ui`, so no other project picks it up.
- Specs (all `@perf`; exact list is fixed after the measurement, proposed):
  - `tests/perf/journey.spec.ts`
    - Should load the inventory within the navigation and paint budget (`standard_user`).
    - Should complete the checkout journey within budget.
    - Should keep the smoke journey within the throttled budget on a slow network (CDP network profile).
    - Should keep sorting the catalog within budget with a 4× slower CPU (CDP CPU throttling).
  - `tests/perf/glitch-user.spec.ts` (`persona: 'performanceGlitch'` at file top, `@known-defect` +
    annotation): Should record the inventory busy loop as a long task over the budget — asserts the 5 s
    loop appears in `longTasks()` and that the inventory budget check **fails** (`.not.toBeWithinBudget`),
    proving the budget can fail. Complements, does not duplicate, the existing relative test
    `performance-glitch-user.spec › … › Should log in seconds slower than the standard user`.
- Every run attaches the measured metrics (JSON attachment + annotation) so the CI run itself is the
  measurement source for future budget changes.
- CI job `perf` in `playwright.yml`: Chromium only, `npx playwright test --project=perf`, blob
  `perf` added to `EXPECTED_BLOBS` and to `merge.needs`; same blob/failure-evidence upload pattern as `extra`.

### Measurement protocol (`[R-REAL]`, before fixing any budget)
1. k6 locally: 3 runs, record p50/p95/max/error rate. If p95 is not comfortably under 500 ms from this
   network, report before keeping the source threshold.
2. Playwright locally: throwaway `tests/perf/zz-perf-measure.spec.ts` (`[R-SCRATCH]`), each metric
   ≥ 20 samples, with and without throttling, standard and glitch user. Deleted in the same turn.
3. Operator validates the tests locally (`.only`, provisional budgets = local max × provisional factor);
   then `.only` removed and a feature branch pushed to CI; read the metric attachments of ≥ 3 runs
   (decision 5).
4. Budget = max observed across local + CI × margin factor (proposed 2×, at least +500 ms for
   network-bound metrics); the factor and the raw numbers are written next to each budget.

### Docs to sync (`[R-SYNC]`, same turn as the tests)
- `PROJECT_CONTEXT.md` §1 (counts, new rows), §2 (k6, CDP), §3 (`performance/`, `tests/perf/`,
  `src/support/performance.ts`), §4 (`API_URL` used by k6), §5 (perf project, tag counts incl. `@perf`),
  §10 (index + inventory).
- `ROADMAP.md` §1; on delivery, P2-02 leaves §2/§5 → `LOGS.md` §2 (≤ 3 lines).
- `AGENTS.md` §1.3 (run commands `--project=perf`, `perf:load`), §3.1 (tag list + budget rule),
  §4.1 (measured perf behavior of SauceDemo), §1.8 (CI layout: `load`, `perf` jobs).
- `README.md` per `[R-README]`: summary line, Executive Summary row, Test Distribution, CI/CD section.

## Left to the builder
- Exact CDP network profile values (start from Chrome DevTools' "Slow 4G"/"Fast 3G" presets) and CPU rate.
- Whether in-app journey timing uses `performance.measure` or step wall clock (decided by measurement stability).
- Final test titles and count (proposed 5) after the measurement; each new test with `.only` until the
  operator validates (`[R-ONLY]`).
