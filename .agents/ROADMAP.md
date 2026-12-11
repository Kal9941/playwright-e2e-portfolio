# ROADMAP.md — Status, Prioritized Backlog and Coordination · playwright-e2e-portfolio

> **Updated:** 2026-12-11 · **How to read:** hot down to `<!-- end-hot -->` — §1 numbers, §2 backlog table (title + 1 line), §3 pointer, §4 multi-session. Cold: §5 body of each item (`Grep "#### P1-01"`). Validation and delivery history: `LOGS.md`.

## 1. Status
- **76 tests** — login 12 · inventory 5 · cart 6 · checkout 5 · API 7 · unit 20 · BDD 21 (same source as `PROJECT_CONTEXT.md` §1); 132 executions across 3 browsers + API + unit + BDD (+11 in mock mode on CI).
- Active exceptions (`.only`/`@only`, `.skip`, `.fixme`, intentionally red): none.
- Version: **v2.0** delivered (BDD layer P1-03 + hermetic mock mode P1-02, run 48622453970); releases `v1.0.0` and `v2.0.0` on GitHub.
- Next: **v3.0 — Playwright feature depth** (plan approved 2026-12-11): 5 phases by layer, each phase a milestone; release `v3.0.0` when phase 5 closes. Goal: exercise the widest set of Playwright features inside real-domain tests, never as isolated showcase specs.

---

## 2. Active prioritized backlog
> One line per item: priority in the ID (`P0` infra/stability · `P1` pending rule/feature · `P2` continuous improvement), title, 1-line summary and where the body is (§5, cold). A delivered item leaves this table and becomes ≤ 3 lines in `LOGS.md` §2.

> **v3 phases** (order of work; a phase starts when the previous one is delivered): **F1** runner foundation · **F2** quality layers · **F3** network and API · **F4** extra target (`the-internet.herokuapp.com`) · **F5** performance and diagnostics.

| ID | v3 | Item | Summary | Detail |
|---|---|---|---|---|
| P1-04 | F1 | Test organization | tags + `--grep` scripts, boxed `test.step` in Page Objects, annotations | §5 P1-04 |
| P1-05 | F1 | Assertion toolkit | `expect.extend` (`toMatchSchema`, `toHavePrice`), `expect.soft`, `expect.poll`, `toPass` | §5 P1-05 |
| P1-06 | F1 | Fixtures and projects | worker-scoped and option fixtures, teardown project | §5 P1-06 |
| P1-07 | F1 | CI at scale | sharding + `blob` reporter + `merge-reports`, `--only-changed`, custom summary reporter | §5 P1-07 |
| P2-01 | F2 | Accessibility and visual checks | axe scan + `toMatchAriaSnapshot` + `toHaveScreenshot` baselines | §5 P2-01 |
| P1-01 | F2 | Special SauceDemo users | `problem_user`, `error_user`, `performance_glitch_user`, `visual_user` | §5 P1-01 |
| P1-08 | F2 | Device and context emulation | mobile projects, locale/timezone, `colorScheme`, offline | §5 P1-08 |
| P1-09 | F3 | Network control on SauceDemo | `route.fulfill`/`abort`, `routeFromHAR` record/replay, `waitForResponse` | §5 P1-09 |
| P2-03 | F3 | Discovery tools | `scan:elements`, `audit:routes`, scheduled `schema:drift`, Chromium `page.coverage` | §5 P2-03 |
| P1-10 | F4 | Browser capabilities (extra target) | downloads, uploads, frames, dialogs, popups, drag-drop, shadow DOM, auth, geolocation… | §5 P1-10 |
| P2-02 | F5 | Performance | k6 load job + Playwright-side metrics (Performance API, CDP throttling) | §5 P2-02 |
| P2-04 | F5 | Checkout first-field clear: root cause | confirm the suspected WebKit remount with an `addInitScript` MutationObserver | §5 P2-04 |

---

## 3. Delivery log
> Lives in `LOGS.md` §2 (write-only; look up by Grep). A new delivery: ≤ 3 lines there, never here.

---

## 4. Uncommitted changes per session (multi-session coordination, `AGENTS.md` `[R-MULTI]`)
> When a file is done in a turn, record it here. Before preparing a commit, read this table. After the commit, delete the lines it covers.

| Session | When (ISO) | Files | Summary |
|---|---|---|---|

---

<!-- end-hot -->

## 5. Backlog item details (cold — full body of each ID in table §2)
> Open with `Grep "#### <ID>"`. When an item changes: the body changes here; the table row only if title/summary changed.

### 🔴 P0 — Infrastructure and stability


### 🟡 P1 — Pending rules and features

#### P1-01 · Special SauceDemo users
- `problem_user` (broken images/sorting), `error_user` (checkout errors), `performance_glitch_user` (slow login → timing assertions), `visual_user` (layout drift → visual checks, links with P2-01).
- Measure each behavior first (`[R-REAL]`), then triage (`[F-TRIAGE]`).
- v3 phase F2: uses the F1 toolkit (`expect.poll`/`toPass` for `performance_glitch_user`, tags) and the P2-01 visual layer for `visual_user`.

#### P1-04 · Test organization (v3 F1)
- Decided 2026-12-11 (operator): intent tags only — `@smoke` (critical path), `@security` (payloads), `@contract` (strict API schema), `@known-defect` (tests crossing a measured app defect); regression = `--grep-invert`. No domain tags (the file path already filters).
- Tags in test/describe details for v1 specs and as Gherkin tags for BDD (playwright-bdd maps them); scripts `test:smoke`, `test:security`, `test:contract`.
- Steps: TC39 decorator `@step` (`src/support/step.ts`) wrapping action methods of the 8 Page Objects and `UsersApi` in `test.step(name, fn, { box: true })`; API steps named `<METHOD> <route>`.
- Annotations: `known-defect` declared in the details of the affected v1 tests (menu race → logout; checkout fill race → checkout describe); no `test.fail` (no confirmed failing product bug).
- **Status 2026-12-11:** validated by the operator and committed; leaves this file for `LOGS.md` §2 after the push and a green CI run. Evidence in `LOGS.md` §1 (p1-04).

#### P1-05 · Assertion toolkit (v3 F1)
- `expect.extend` custom matchers in the fixtures: `toMatchSchema(zodSchema)` (replaces manual parse in API specs), `toHavePrice(oracle)` for money values.
- `expect.soft` where one screen has several independent facts (checkout overview totals); `expect.poll` for API eventual checks; `toPass` for multi-step settle (menu race), replacing ad-hoc retry loops where it proves the same thing.
- Each matcher pinned by a unit test in `tests/unit/`.

#### P1-06 · Fixtures and projects (v3 F1)
- Worker-scoped fixtures for expensive shared state (API client, catalog oracle); option fixtures (`{ option: true }`) set per project (e.g. `apiMode`, `persona`).
- Teardown project linked to `setup` (`teardown:`) to clean `playwright/.auth/` and session artifacts.
- `webServer` stays out (no own app) unless F4 needs a local echo server.

#### P1-07 · CI at scale (v3 F1)
- UI matrix sharded (`--shard=i/n`) with the `blob` reporter, then one job runs `npx playwright merge-reports` into a single HTML report.
- PR runs use `--only-changed=origin/main` as a fast gate before the full matrix; `--last-failed` documented for local reruns.
- Custom reporter (`src/support/reporters/`) writing a Markdown summary (counts, failure categories from the classifier) to `GITHUB_STEP_SUMMARY`.

#### P1-08 · Device and context emulation (v3 F2)
- Mobile projects from `devices` (one iPhone on WebKit, one Pixel on Chromium) running the `@smoke` subset; measure SauceDemo's responsive layout first.
- Context options exercised with a real assertion each: `locale`/`timezoneId`, `colorScheme`, `context.setOffline(true)`, `reducedMotion`.

#### P1-09 · Network control on SauceDemo (v3 F3)
- `page.route` with `fulfill`/`abort` for what SauceDemo cannot produce on demand: broken product images, failed static assets; `[R-MOCK]` applies (mock born from measurement).
- `routeFromHAR` record (`update: true`) and replay of an inventory session; `page.waitForResponse`/`waitForRequest` for network-backed assertions.
- `context.route` vs `page.route` scope and `route.continue` with header override, each in a real-domain test.

#### P1-10 · Browser capabilities on an extra target (v3 F4)
- New target `the-internet.herokuapp.com` (operator decision 2026-12-11): new `EXTRA_URL` in `env.ts`, own project and Page Objects; SauceDemo/JSONPlaceholder stay the main domain.
- Candidates, each kept only if the target exposes it (`[R-REAL]`): downloads (`waitForEvent('download')`), uploads (`setInputFiles`, `filechooser`), frames (`frameLocator`), dialogs (`page.on('dialog')`), new tabs (`context.waitForEvent('page')`), drag-and-drop, hovers, shadow DOM, basic auth (`httpCredentials`), geolocation and permissions, `addLocatorHandler` for an overlay, `page.clock`, `routeWebSocket`.
- Triage the list with `[F-TRIAGE]` after measuring; an item without a stage is dropped, never faked.

### 🟢 P2 — Continuous improvement

#### P2-01 · Accessibility and visual checks (v3 F2)
- `@axe-core/playwright` scan per page with a documented baseline of known violations.
- `toMatchAriaSnapshot` for the structure of each SauceDemo page (stable across browsers, cheaper than pixels).
- `toHaveScreenshot` with `mask` for dynamic areas and `stylePath` to hide noise; baselines per browser, updated only via `--update-snapshots` on an approved change.

#### P2-02 · Performance (v3 F5)
- Port `performance/user_api_load.js` (p95 < 500 ms, errors < 1%) and run it as a separate CI job.
- Playwright side: navigation/paint metrics via `page.evaluate` on the Performance API with a budget assertion; CDP session (Chromium) for network/CPU throttling on the `@smoke` path.

#### P2-03 · Discovery tools (v3 F3)
- `scan:elements`: download the SauceDemo bundle, inventory every `data-test`, alert on new/removed values used by Page Objects.
- `audit:routes`: static check of `UsersApi` methods × API specs (method without test). `schema:drift`: compare live responses with the Zod schemas on a schedule.
- Chromium `page.coverage` (JS) over the UI suite: report which bundle code the tests exercise, as input for gaps.

#### P2-04 · Checkout first-field clear: root cause (v3 F5)
- Measured: WebKit only, 1–4% of runs, first field cleared ~7 ms after fill; component has no reset code (bundle read 2026-12-10).
- Instrumenting the page (node identity, history hooks) made the race disappear (0/120). Next idea: compare node identity through a MutationObserver installed by `addInitScript` before navigation.
- Test-side handling stays in `CheckoutInfoPage.fill()` until the cause is known.
