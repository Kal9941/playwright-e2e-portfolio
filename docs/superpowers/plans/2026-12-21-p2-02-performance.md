# P2-02 · Performance — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** k6 load job on JSONPlaceholder (warning-only thresholds) + a dedicated Chromium `perf` project asserting measured navigation/paint budgets on SauceDemo, with CDP throttling and a glitch-user proof that the budget can fail.
**Architecture:** `PerfProbe` (support module, fixture `perf`) reads Performance API entries and drives CDP; budgets live in `src/data/perfBudgets.ts`; `toBeWithinBudget` matcher asserts them; specs in `tests/perf/` run only in project `perf` (1 worker, no retries) and its own blocking CI job. k6 runs in a separate `load` job.
**Tech Stack:** Playwright Test 1.65, TypeScript 7, k6 v2.x, GitHub Actions.
**Spec:** `docs/superpowers/specs/2026-12-21-p2-02-performance-design.md`

## Global Constraints
- `[R-POM]`: no `page.evaluate` / CDP / locator in specs; specs import `test`/`expect` from `src/fixtures/ui.ts` only.
- `[R-ONLY]`: every new Playwright test is born with `.only` and keeps it until the operator says "validated".
- `[R-RUN]`: local runs isolated (`--project=perf -g "<title>"`, or `--project=unit` for the matcher); never the full suite.
- `[R-REAL]`: no budget number is written before it is measured (protocol in the spec); each budget carries its raw numbers in a comment.
- `[R-SCRATCH]`: throwaway measurement only as `tests/perf/zz-*.spec.ts`, deleted in the same turn; never committed.
- `[R-COMMITOK]`: commit/push checkpoints below happen only with the operator's explicit approval for that commit; Conventional Commits in English, no AI attribution.
- English comments; tags: `@perf` (new, approved 2026-12-21) + existing `@known-defect`; new async actions get `@step()`.
- k6: exit 99 (threshold) → `::warning` + green; any other non-zero exit → red. No job-level `continue-on-error`.
- `perf` project: Chromium (`Desktop Chrome`), `testDir: './tests/perf'`, `workers: 1`, `retries: 0`, `dependencies: ['setup']`, `storageState: AUTH_STATE_FILE`.

## Review Focus
1. Budget check reading a metric the page never produced (e.g. LCP missing on WebKit-like paths, or 0) must fail loudly, not pass as "0 ≤ budget" → `PerfProbe` throws when an entry is absent; test in Task 2 (missing-entry proof via `about:blank`).
2. Throttling must not leak into the next test on the same worker → CDP session is per-page and the page is per-test; Task 3 test order puts an unthrottled test after a throttled one and asserts it within the unthrottled budget.
3. `perf` specs must never be picked up by `chromium`/`mobile-*` projects → they live in `tests/perf/`; Task 3 verifies with `npx playwright test --list --project=chromium | grep -c tests/perf` = 0.
4. k6 against an unreachable target must go red, not warn: k6 also exits 99 there (`http_req_failed` breached), so the wrapper tells them apart by passed checks (0 → red) → Task 4 step 4 with `API_URL=http://127.0.0.1:9`.
5. A missing `perf` blob must show as incomplete in the merged summary → `perf` in `EXPECTED_BLOBS` (Task 5).

---

### Task 1: `toBeWithinBudget` matcher

**Files:**
- Modify: `src/support/matchers.ts`
- Test: `tests/unit/matchers.spec.ts`

**Interfaces:**
- Produces: `expect(valueMs: number).toBeWithinBudget(budgetMs: number, label: string)` — sync, `.not` supported.

- [ ] **Step 1: Write the failing tests** (in `tests/unit/matchers.spec.ts`, `describe('Domain matchers')`, with `.only` on each new test):
  - `Should pass toBeWithinBudget at or under the budget` → `expect(400).toBeWithinBudget(500, 'inventory LCP'); expect(500).toBeWithinBudget(500, 'inventory LCP');`
  - `Should fail toBeWithinBudget with a message the classifier labels ASSERTION_MISMATCH` → catch message of `expect(612).toBeWithinBudget(500, 'inventory LCP')`; assert it contains `inventory LCP`, `Expected:`, `500`, `Received:`, `612`, and `classifyFailure(message).category === 'ASSERTION_MISMATCH'`.
  - `Should support .not on toBeWithinBudget` → `expect(612).not.toBeWithinBudget(500, 'x')` passes; `expect(() => expect(400).not.toBeWithinBudget(500, 'x')).toThrow('over the budget')`.
- [ ] **Step 2: Run, expect FAIL** — `npx playwright test tests/unit/matchers.spec.ts --project=unit` → `toBeWithinBudget is not a function`.
- [ ] **Step 3: Implement** `toBeWithinBudget(received: number, budgetMs: number, label: string)` in the `expect.extend` block: `pass = received <= budgetMs`; message uses `matcherHint`, a line `Budget:   <label>`, then `Expected: <= <budget> ms` and `Received: <value> ms` (the `Expected:`/`Received:` lines keep ASSERTION_MISMATCH); the `.not` message says `Expected <label> to be over the budget`. Non-finite `received` → fail with `Received: <value> (not a measurement)`.
- [ ] **Step 4: Run, expect PASS** (same command, 3 new + 3 old green); `npm run typecheck` green.

### Task 2: `PerfProbe`, fixture and provisional budgets + local measurement

**Files:**
- Create: `src/support/performance.ts`, `src/data/perfBudgets.ts`
- Modify: `src/fixtures/ui.ts` (fixture `perf`, `UiFixtures.perf: PerfProbe`)
- Scratch (deleted in-turn): `tests/perf/zz-perf-measure.spec.ts`

**Interfaces:**
- Produces:
  - `type NavigationMetrics = { ttfb: number; domContentLoaded: number; load: number; fcp: number; lcp: number }` (ms from navigation start).
  - `type ThrottleProfile = { latencyMs: number; downloadKbps: number; uploadKbps: number } | { cpuRate: number }`.
  - `class PerfProbe { constructor(page: Page); @step() observe(): Promise<void>; @step() navigation(): Promise<NavigationMetrics>; @step() longTasks(): Promise<number[]>; @step() throttle(profile: ThrottleProfile): Promise<void>; @step() measure<T>(label: string, action: () => Promise<T>): Promise<number> }`.
  - `PERF_BUDGETS: { inventoryLoad: NavigationMetrics; checkoutJourneyMs: number; throttledSmokeMs: number; cpuSortMs: number }` and `THROTTLE_PROFILES: { slowNetwork: ThrottleProfile; slowCpu: ThrottleProfile }` in `src/data/perfBudgets.ts`.
- [ ] **Step 1:** `observe()` = `page.addInitScript` registering buffered `PerformanceObserver`s for `largest-contentful-paint` and `longtask` into `window.__perf` (must be called before `goto`). `navigation()` reads `performance.getEntriesByType('navigation'|'paint')` + `__perf.lcp`; **throws** `PerfProbe: no <entry> entry` when any is absent. `throttle()` lazily opens one `context.newCDPSession(page)` and sends `Network.enable` + `Network.emulateNetworkConditions` (`offline:false`, throughput in bytes/s) or `Emulation.setCPUThrottlingRate`. `measure()` = wall clock (`performance.now()` in Node) around `action`, returned in ms; also `testInfo` attachment is done by the spec, not here.
- [ ] **Step 2:** Fixture `perf: async ({ page }, use) => use(new PerfProbe(page))` in `src/fixtures/ui.ts`.
- [ ] **Step 3: Missing-entry proof (Review Focus 1)** — scratch test in `zz-perf-measure.spec.ts`: `await perf.observe(); await page.goto('about:blank'); await expect(perf.navigation()).rejects.toThrow('PerfProbe: no')`. Run `npx playwright test tests/perf/zz-perf-measure.spec.ts --project=chromium` (the `perf` project does not exist yet) → PASS.
- [ ] **Step 4: Local measurement (`[R-REAL]`)** — same scratch file, `--repeat-each=20 --workers=1`, `SESSION_LABEL=p2-02`: inventory `navigation()` (standard), checkout journey `measure()`, smoke journey under `slowNetwork` (start: latency 150 ms, 1 600 kbps down, 750 kbps up), sort under `slowCpu` (start: rate 4), glitch-user `longTasks()` (persona in a second scratch file `zz-perf-glitch.spec.ts`). Collect min/median/max per metric into the scratch folder.
- [ ] **Step 5:** Write `src/data/perfBudgets.ts` with **provisional** budgets = local max × 2 (network-bound metrics at least local max + 500 ms), each with a comment `// measured 2026-12-21, local N=20: min/med/max = …; provisional ×2 — CI measurement pending`. Report the raw table to the operator.
- [ ] **Step 6:** Delete both `zz-*` files; `npm run typecheck` green.

### Task 3: `perf` project and the five `@perf` tests (stop for "validated")

**Files:**
- Modify: `playwright.config.ts` (project `perf`), `package.json` (`"test:perf": "playwright test --project=perf"`)
- Create: `tests/perf/journey.spec.ts`, `tests/perf/glitch-user.spec.ts`

**Interfaces:**
- Consumes: Task 1 matcher; Task 2 `perf` fixture, `PERF_BUDGETS`, `THROTTLE_PROFILES`; existing `inventoryPage`, `flow`, `cartPage`, `checkoutInfoPage`, `checkoutOverviewPage`, `checkoutCompletePage`, `persona` option, `buildCheckoutCustomer()` (`src/data/factories.ts`), `SortOption` (`'az' | 'za' | 'lohi' | 'hilo'`).
- [ ] **Step 1: Config** — add project `perf` per Global Constraints (`fullyParallel: false`). Verify Review Focus 3: `npx playwright test --list --project=chromium | grep -c "tests[\\/]perf"` → `0`; `--list --project=perf` lists only `tests/perf`.
- [ ] **Step 2: `journey.spec.ts`** — `test.describe('Performance budgets', { tag: '@perf' })`, every test `.only`, each attaches its measured value(s) as JSON (`testInfo.attach('perf-metrics', …)`) and an annotation `perf-metrics`. Order matters (Review Focus 2):
  1. `Should load the inventory within the navigation and paint budget` — `observe()`, `inventoryPage.goto()`, `navigation()`; `expect.soft(m.<k>).toBeWithinBudget(PERF_BUDGETS.inventoryLoad.<k>, 'inventory <k>')` for each of the 5 keys.
  2. `Should keep the smoke journey within the throttled budget on a slow network` — `throttle(THROTTLE_PROFILES.slowNetwork)`, `measure('smoke journey', …)` around inventory goto → add backpack → cart → checkout complete; asserts `throttledSmokeMs` and that the complete page shows its header.
  3. `Should complete the checkout journey within budget` — unthrottled, same journey, asserts `checkoutJourneyMs` (runs after the throttled test on the same worker: proves no leak).
  4. `Should keep sorting the catalog within budget with a 4× slower CPU` — `throttle(THROTTLE_PROFILES.slowCpu)`, `measure` around `inventoryPage.sortBy('hilo')`; asserts `cpuSortMs` and the sorted price order against `PRODUCTS` (oracle, `[R-AFP]`).
- [ ] **Step 3: `glitch-user.spec.ts`** — `test.use({ persona: 'performanceGlitch' })` at file top; `describe('performance_glitch_user budgets', { tag: ['@perf', '@known-defect'], annotation: GLITCH })` (same annotation text as `tests/ui/personas/performance-glitch-user.spec.ts`). `.only` test `Should record the inventory busy loop as a long task over the budget`: `observe()`, `inventoryPage.goto()` (slow-render timeout 15 s), `expect(Math.max(...await perf.longTasks())).toBeGreaterThanOrEqual(4_000)` and `expect(m.lcp).not.toBeWithinBudget(PERF_BUDGETS.inventoryLoad.lcp, 'inventory lcp')` — if measurement shows LCP is not the metric the loop delays, use the one that is (record which in `perfBudgets.ts`).
- [ ] **Step 4: Run each test isolated** — `SESSION_LABEL=p2-02 npx playwright test --project=perf -g "<title>"` → all PASS; then `--project=perf --repeat-each=5` → 25/25 + 5/5 green; `npm run typecheck` green.
- [ ] **Step 5: Negative proof** — temporarily set one budget to 1 ms, run that test → FAIL with `ASSERTION_MISMATCH` and the budget label in `reports/failures/p2-02/last-failure.log`; revert.
- [ ] **Step 6: Delivery footer (§1.3) and STOP** — report to the operator with `[R-TEST-ID]`s (`journey.spec › Performance budgets › … [perf]`, `glitch-user.spec › performance_glitch_user budgets › … [perf]`, `matchers.spec › Domain matchers › … [unit]`), the `.only` grep, `npx playwright test --project=perf --ui`, and wait for "validated". Do not continue to Task 5 without it (`[R-LOCK]`).

### Task 4: k6 load script and `load` job

**Files:**
- Create: `performance/user_api_load.js`, `scripts/run-k6.sh`
- Modify: `package.json` (`"perf:load": "k6 run performance/user_api_load.js"`), `.github/workflows/playwright.yml` (job `load`)

**Interfaces:**
- Produces: CI job id `load` (not in `merge.needs`, not in `EXPECTED_BLOBS`).
- [ ] **Step 1: Measure first** — `k6 run C:/Projetos/qa-cypress-portfolio/performance/user_api_load.js` ×3 locally; record p50/p95/max/error rate. If p95 ≥ 400 ms locally, report to the operator before keeping `p(95)<500`.
- [ ] **Step 2: Port** — same stages, thresholds and checks as the source (spec, k6 section); URL `${__ENV.API_URL || 'https://jsonplaceholder.typicode.com'}/users`; English comments. `handleSummary(data)` returns `{ stdout: <markdown>, [__ENV.GITHUB_STEP_SUMMARY]: <markdown> }` (second key only when set); markdown = table of p50, p95, max, `http_req_failed` rate, checks passed/total, and each threshold ✅/⚠️.
- [ ] **Step 3: Wrapper `scripts/run-k6.sh`** — runs `npm run perf:load`; exit 0 → 0; exit 99 → if checks passed count > 0 print `::warning title=k6 thresholds::<which>` and exit 0, else exit 99 (nothing ran successfully = red, Review Focus 4); any other code → that code. The summary JSON needed for "checks passed" comes from `handleSummary` also writing `reports/k6/summary.json`.
- [ ] **Step 4: Verify locally** — `bash scripts/run-k6.sh` → 0 with the summary table; `API_URL=http://127.0.0.1:9 bash scripts/run-k6.sh` → non-zero, no warning; a temporary `p(95)<1` threshold → 0 with `::warning` (revert).
- [ ] **Step 5: Job `load`** — `needs: quality-gates`, same `if` guard as the other jobs (`update_snapshots != 'true'`), `actions/checkout@v4`, `grafana/setup-k6-action@v1`, `run: bash scripts/run-k6.sh`. No `continue-on-error`.

### Task 5: `perf` CI job, CI measurement and final budgets

**Files:**
- Modify: `.github/workflows/playwright.yml` (job `perf`, `merge.needs`, `EXPECTED_BLOBS`), `src/data/perfBudgets.ts`, `tests/perf/*.spec.ts` (`.only` removed)

- [ ] **Step 1 (after "validated"):** remove `.only` from the 8 new tests (`grep -rn "\.only(" tests/` → empty).
- [ ] **Step 2: Job `perf`** — copy of job `extra` with `name: Performance budgets`, `BLOB_REPORT: perf`, `run: npx playwright test --project=perf` (the `setup` dependency runs with it). Add `perf` to `merge.needs` and to `EXPECTED_BLOBS` (Review Focus 5).
- [ ] **Step 3: Commit checkpoint (`[R-COMMITOK]`)** — ask the operator; branch `feat/p2-02-performance`, commit `feat(perf): add the k6 load job and the Playwright performance budgets`, push, open PR. Spec + plan files go in this commit.
- [ ] **Step 4: CI measurement** — ≥ 3 runs of the `perf` job (re-run via `gh run rerun <id> --job <perf job id>`); download the `perf-metrics` attachments from the merged HTML/blob; table of CI max per metric. Confirm the `load` job is green and its summary table renders.
- [ ] **Step 5: Final budgets** — `max(local max, CI max) × 2` (network-bound: at least + 500 ms); update each comment with local and CI raw numbers and the factor; second push on the same branch; that run green.

### Task 6: Docs sync (`[R-SYNC]`, `[R-INCR]`)

**Files:**
- Modify: `.agents/PROJECT_CONTEXT.md`, `.agents/ROADMAP.md`, `.agents/AGENTS.md`, `README.md`

- [ ] **Step 1:** `PROJECT_CONTEXT.md` — §1 rows `tests/perf/journey.spec.ts` (4) and `tests/perf/glitch-user.spec.ts` (1), `matchers.spec.ts` 3 → 6, total **159 → 167** (unit 37 → 40) and executions +5 perf (+setup) +3 unit; k6 line outside the count; §2 k6 + CDP; §3 `performance/`, `scripts/run-k6.sh`, `tests/perf/`, `src/support/performance.ts`, `src/data/perfBudgets.ts`; §5 perf project + `@perf` tag count; §10.0 + §10.x inventory entries.
- [ ] **Step 2:** `ROADMAP.md` §1 counts and v3 progress (11 of 12; remaining P2-04); P2-02 leaves §2 and §5; `LOGS.md` §2 ≤ 3 lines with the green run id.
- [ ] **Step 3:** `AGENTS.md` — §1.3 commands (`--project=perf`, `npm run perf:load`), §3.1 tag list + "budgets change only from a new measurement" rule, §4.1 measured SauceDemo perf facts (cold), §1.8 CI layout with `load` and `perf` jobs (cold).
- [ ] **Step 4:** `README.md` per `[R-README]` (§7): summary line 167 tests, Executive Summary row (performance: measured budgets + k6 p95), Test Distribution rows + total, CI/CD section (`load`, `perf`); tell the operator that the `agents-context-framework` table and the profile README need the new number.
- [ ] **Step 5:** `npm run docs:lint` and `npm run typecheck` green; commit checkpoint (`[R-COMMITOK]`) on the same branch; CI green.
