# ROADMAP.md — Status, Prioritized Backlog and Coordination · playwright-e2e-portfolio

> **Updated:** 2026-12-10 · **How to read:** hot down to `<!-- fim-quente -->` — §1 numbers, §2 backlog table (title + 1 line), §3 pointer, §4 multi-session. Cold: §5 body of each item (`Grep "#### P1-01"`). Validation and delivery history: `HISTORICO.md`.

## 1. Status
- **67 tests** — login 12 · inventory 5 · cart 6 · checkout 5 · API 7 · unit 11 · BDD 21 (same source as `PROJECT_CONTEXT.md` §1); 123 executions across 3 browsers + API + unit + BDD.
- Active exceptions (`.only`/`@only`, `.skip`, `.fixme`, intentionally red): none.
- Version: **v1.0** delivered and green on CI (run 48605376034); v2.0 in progress: P1-03 done locally (21 BDD scenarios + CI job), pending its first green CI run; P1-02 (mocks) next.

---

## 2. Active prioritized backlog
> One line per item: priority in the ID (`P0` infra/stability · `P1` pending rule/feature · `P2` continuous improvement), title, 1-line summary and where the body is (§5, cold). A delivered item leaves this table and becomes ≤ 3 lines in `HISTORICO.md` §2.

| ID | Item | Summary | Detail |
|---|---|---|---|
| P1-01 | Special SauceDemo users | cover `problem_user`, `error_user`, `performance_glitch_user`, `visual_user` | §5 P1-01 |
| P1-02 | Hermetic mock mode (`BaseMock`) | Strategy-pattern `page.route` layer with `USE_MOCKS`, born from real measurements | §5 P1-02 |
| P1-03 | BDD layer (v2.0) | `playwright-bdd` with the same `.feature` files as `qa-cypress-portfolio` | §5 P1-03 |
| P2-01 | Accessibility and visual checks (v3.0) | `@axe-core/playwright` + `toHaveScreenshot` baselines | §5 P2-01 |
| P2-02 | k6 performance | port the k6 scenario and SLA thresholds of `qa-cypress-portfolio` | §5 P2-02 |
| P2-03 | Remaining discovery tools | `scan:elements` (bundle data-test inventory) and `audit:routes` / `schema:drift` | §5 P2-03 |
| P2-04 | Checkout first-field clear: root cause | confirm the suspected remount on WebKit without instrumentation hiding the race | §5 P2-04 |

---

## 3. Delivery log
> Lives in `HISTORICO.md` §2 (write-only; look up by Grep). A new delivery: ≤ 3 lines there, never here.

---

## 4. Uncommitted changes per session (multi-session coordination, `AGENTS.md` `[R-MULTI]`)
> When a file is done in a turn, record it here. Before preparing a commit, read this table. After the commit, delete the lines it covers.

| Session | When (ISO) | Files | Summary |
|---|---|---|---|
| | | | |

---

<!-- fim-quente -->

## 5. Backlog item details (cold — full body of each ID in table §2)
> Open with `Grep "#### <ID>"`. When an item changes: the body changes here; the table row only if title/summary changed.

### 🔴 P0 — Infrastructure and stability


### 🟡 P1 — Pending rules and features

#### P1-01 · Special SauceDemo users
- `problem_user` (broken images/sorting), `error_user` (checkout errors), `performance_glitch_user` (slow login → timing assertions), `visual_user` (layout drift → visual checks, links with P2-01).
- Measure each behavior first (`[R-REAL]`), then triage (`[F-TRIAGE]`).

#### P1-02 · Hermetic mock mode (`BaseMock`)
- Decided 2026-12-10: transport swap inside `UsersApi` (Strategy pattern), not `page.route`: `page.route` does not intercept the `request` API client and SauceDemo makes no API calls. `USE_MOCKS=true` answers from fixtures, `false` hits JSONPlaceholder.
- Fixtures must come from real responses; contracts validated with the same Zod schemas. Re-enables `R-ENVCHECK` (`AGENTS.md` §0.2).
- Order: second block of v2.0, after P1-03 is green on CI.

#### P1-03 · BDD layer (v2.0)
- `playwright-bdd` generating Playwright tests from `.feature` files, reusing the Page Objects and fixtures.
- Keep the plain specs as the v1 layer, like `qa-cypress-portfolio` keeps `v1_legacy/`.
- Decided 2026-12-10: first block of v2.0. `[F-TRIAGE]` done: all 21 scenarios already covered by v1, all 4 features approved for port (parity, not coverage); BDD UI runs on Chromium only.
- Port with `[R-AFP]` upgrades: security payloads assert message + no navigation + no JS dialog (long input 1,000 chars); API DELETE asserts body `{}`.

### 🟢 P2 — Continuous improvement

#### P2-01 · Accessibility and visual checks (v3.0)
- `@axe-core/playwright` scan per page with a documented baseline of known violations.
- `toHaveScreenshot` with masks for dynamic areas; baselines per browser.

#### P2-02 · k6 performance
- Port `performance/user_api_load.js` (p95 < 500 ms, errors < 1%) and run it as a separate CI job.

#### P2-03 · Remaining discovery tools
- `scan:elements`: download the SauceDemo bundle, inventory every `data-test`, alert on new/removed values used by Page Objects.
- `audit:routes`: static check of `UsersApi` methods × API specs (method without test). `schema:drift`: compare live responses with the Zod schemas on a schedule.

#### P2-04 · Checkout first-field clear: root cause
- Measured: WebKit only, 1–4% of runs, first field cleared ~7 ms after fill; component has no reset code (bundle read 2026-12-10).
- Instrumenting the page (node identity, history hooks) made the race disappear (0/120). Next idea: compare node identity through a MutationObserver installed by `addInitScript` before navigation.
- Test-side handling stays in `CheckoutInfoPage.fill()` until the cause is known.
