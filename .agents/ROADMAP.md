# ROADMAP.md — Status, Prioritized Backlog and Coordination · playwright-e2e-portfolio

> **Updated:** 2026-12-11 · **How to read:** hot down to `<!-- end-hot -->` — §1 numbers, §2 backlog table (title + 1 line), §3 pointer, §4 multi-session. Cold: §5 body of each item (`Grep "#### P1-01"`). Validation and delivery history: `LOGS.md`.

## 1. Status
- **168 tests** — login 12 · inventory 5 · cart 6 · checkout 6 · a11y 12 · visual 6 · personas 23 · context 4 · mobile 2 · network 5 · extra 13 · perf 5 · API 7 · unit 41 · BDD 21 (same source as `PROJECT_CONTEXT.md` §1); 336 executions across 3 browsers + 2 phones + extra target + perf + API + unit + BDD (21 `@visual` run on Linux only), +11 in mock mode (`api-mock`, `bdd-api-mock`) = 347.
- Active exceptions (`.only`/`@only`, `.skip`, `.fixme`, intentionally red): none (`@visual` skips off Linux by design).
- Version: **v2.0** delivered (BDD layer P1-03 + hermetic mock mode P1-02, run 48622453970); releases `v1.0.0` and `v2.0.0` on GitHub.
- Next: **v3.0 — Playwright feature depth** (plan approved 2026-12-11): 5 phases by layer, each phase a milestone; release `v3.0.0` when phase 5 closes. Goal: exercise the widest set of Playwright features inside real-domain tests, never as isolated showcase specs.
- **v3 progress (2026-12-11):** 10 of 12 items delivered — **F1 closed** (P1-04, P1-05, P1-06, P1-07) · **F2 closed** (P2-01, P1-01, P1-08) · **F3 closed** (P1-09, P2-03) · **F4 closed** (P1-10) (`LOGS.md` §2). Remaining: **F5** P2-02, P2-04.
- **Resume here:** P2-02 in progress on branch `feat/p2-02-performance` (plan `docs/superpowers/plans/2026-12-21-p2-02-performance.md`): tasks 1–4 done and validated locally (2026-12-21); next: commit + push → CI measurement (≥ 3 runs) → final budgets; then P2-04.

---

## 2. Active prioritized backlog
> One line per item: priority in the ID (`P0` infra/stability · `P1` pending rule/feature · `P2` continuous improvement), title, 1-line summary and where the body is (§5, cold). A delivered item leaves this table and becomes ≤ 3 lines in `LOGS.md` §2.

> **v3 phases** (order of work; a phase starts when the previous one is delivered): **F1** runner foundation · **F2** quality layers · **F3** network and API · **F4** extra target (`the-internet.herokuapp.com`) · **F5** performance and diagnostics.

| ID | v3 | Item | Summary | Detail |
|---|---|---|---|---|
| P2-02 | F5 | Performance | k6 load job + Playwright-side metrics (Performance API, CDP throttling) | §5 P2-02 |
| P2-04 | F5 | Checkout first-field clear: root cause | confirm the suspected WebKit remount with an `addInitScript` MutationObserver | §5 P2-04 |
| P2-05 | post-v3 | Cloud device farm | run the `@smoke` path on real browsers/devices in a cloud grid (BrowserStack / LambdaTest) as a separate CI job | §5 P2-05 |

---

## 3. Delivery log
> Lives in `LOGS.md` §2 (write-only; look up by Grep). A new delivery: ≤ 3 lines there, never here.

---

## 4. Uncommitted changes per session (multi-session coordination, `AGENTS.md` `[R-MULTI]`)
> When a file is done in a turn, record it here. Before preparing a commit, read this table. After the commit, delete the lines it covers.

| Session | When (ISO) | Files | Summary |
|---|---|---|---|
| p2-02 | 2026-12-21 | `src/support/{performance,matchers}.ts`, `src/data/perfBudgets.ts`, `src/fixtures/ui.ts`, `tests/perf/*`, `tests/unit/matchers.spec.ts`, `performance/user_api_load.js`, `scripts/run-k6.sh`, `playwright.config.ts`, `package.json`, `.github/workflows/playwright.yml`, `README.md`, `.agents/*`, `docs/superpowers/{specs,plans}/2026-12-21-p2-02-*` | P2-02 performance (validated, not committed) |
| profile-review | 2026-12-21 | `.agents/ROADMAP.md` | P2-05 cloud device farm added to the backlog (operator request from the profile review; not committed) |

---

<!-- end-hot -->

## 5. Backlog item details (cold — full body of each ID in table §2)
> Open with `Grep "#### <ID>"`. When an item changes: the body changes here; the table row only if title/summary changed.

### 🔴 P0 — Infrastructure and stability


### 🟡 P1 — Pending rules and features

### 🟢 P2 — Continuous improvement

#### P2-02 · Performance (v3 F5)
- Port `performance/user_api_load.js` (p95 < 500 ms, errors < 1%) and run it as a separate CI job.
- Playwright side: navigation/paint metrics via `page.evaluate` on the Performance API with a budget assertion; CDP session (Chromium) for network/CPU throttling on the `@smoke` path.

#### P2-04 · Checkout first-field clear: root cause (v3 F5)
- Measured: WebKit only, 1–4% of runs, first field cleared ~7 ms after fill; component has no reset code (bundle read 2026-12-10).
- Instrumenting the page (node identity, history hooks) made the race disappear (0/120). Next idea: compare node identity through a MutationObserver installed by `addInitScript` before navigation.
- Test-side handling stays in `CheckoutInfoPage.fill()` until the cause is known.

#### P2-05 · Cloud device farm (post-v3)
- Origin: profile review 2026-12-21 — "cloud device farm" is a frequent mid-level QA job requirement and no public repo shows it yet; this repo already runs 3 engines + 2 emulated phones, so it is the natural home.
- Scope: a separate, non-blocking CI job that runs the `@smoke` path on real browsers/devices in a cloud grid (BrowserStack Automate or LambdaTest; pick by open-source plan terms), with credentials only in GitHub secrets (`[R-PRIVATE]`) and the job skipped when they are absent (forks, local runs).
- Done when: green run linked in `LOGS.md`, README badge/section, and the grid's limits (parallel sessions, minutes) documented.
