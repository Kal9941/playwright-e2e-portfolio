# AGENTS.md — Agent Operating Rules · playwright-e2e-suite

> **Updated:** 2026-12-23 · **ACF template:** v2.11.0, QA profile · **Stable anchors:** `[R-*]` = rule, `[F-*]` = flow — cite the anchor, never "item N". · **Always-check list:** §0 `[R-CHECK]`.
> **One home per fact:** rules and lessons → this file · system, contracts and inventory → `PROJECT_CONTEXT.md` · status and backlog → `ROADMAP.md` · what already happened → `LOGS.md`.
> **How to read:** hot down to `<!-- end-hot -->` (the `init-project-context` skill reads only that); the rest is cold, opened on demand via the **Reading map** below. Section numbers are kept on both sides.
> **Framework:** [Agents Context Framework](https://github.com/Kal9941/agents-context-framework). File names, the `<!-- end-hot -->` marker and skill names are ACF protocol tokens and stay verbatim. §0 is ported from `cypress-enterprise-suite`; anchor map in §0.4 (cold).

## Reading map (on demand)
> **Hot** = everything above `<!-- end-hot -->`. **Cold** = sections below the marker, original numbering; open with `Grep '^#+ <no.>'` → `Read` from that line to the next heading. The "Read when" column is the trigger: no trigger, no read.

| Section (cold) | Answers | Read when |
|---|---|---|
| §0.4 Anchor map | which Cypress-suite rule each anchor ports, and which were left out | comparing with `cypress-enterprise-suite`; a rule seems missing |
| §1.2.1 Diagnostic techniques | how to measure before assuming (trace, probes, repeat-each) | opening any investigation; `[F-FAIL]` |
| §1.7 `[R-TOOLS]` | failure trace, inspector, snapshots and project scripts | before picking a selector on a new screen; reading any failure |
| §1.8 `[R-REPO]` | GitHub publishing, CI layout and git pitfalls of this machine | before a push, a new workflow file or a CI change; a push is rejected |
| §2.3 Failure signatures | what each recurring message/symptom means | `[F-FAIL]`, with the failure log at hand |
| §3.3 `[R-MOCK]` | network mocking lessons (`page.route`) | before writing or changing any mock |
| §3.4 `[R-SCHEMA]` | contract rules per route | before touching `src/api/schemas.ts` or an API spec |
| §3.5 `[R-SEL]` | selectors, documented exceptions, web-first waits | before picking a selector; "not found" / "not visible" errors |
| §3.6 `[R-AFP]` | assertions that pass without proving anything | writing or reviewing an assertion |
| §4.x `[R-UI]` | how SauceDemo really behaves, incl. measured app defects | the task touches that screen; before assuming behavior |
| §5 `[R-ERR]` | failure categories, artifacts, reporters | reading a failure; changing reporter/runner config |
| §7 `[R-README]` | public README standard: title, badges, section order, author, license | before editing `README.md`; a test count, tool version or CI change |
| `PROJECT_CONTEXT.md` §6+ | business rules, contracts, inventory | see that file's map |
| `ROADMAP.md` §5 | full body of each backlog item | picking an item from table §2 (`Grep "#### <ID>"`) |
| §6.2–§6.3 `[R-SKILL]` | project specifics of `update-context` and `pre-commit` | when that skill runs (it opens its own subsection with `Grep '^### 6.2'` / `'^### 6.3'`) |
| `LOGS.md` (Grep by issue/PR/id) | what was validated, how, and what was removed on purpose | operator cites an issue/PR; `[F-CREATE]` step 1; a validated test breaks |

---

## 0. Core directives — always check `[R-CHECK]`
Operating discipline checklist, not testing technique (that is §1–§5). Valid for **every** turn, not only when the operator asks.

| When | Check |
|---|---|
| Planning the turn: 2+ tasks, none depending on another's result `[R-AGENTS]` | **Delegate each independent task to a subagent, all in the same message so they run in parallel**, instead of doing them in series. Rules: (1) only independent, non-trivial tasks — what the next action needs, or fits in 1–2 Grep/Read calls, stays in the main conversation; (2) self-contained briefing (goal, files, what was ruled out, narrow scope) — the subagent cannot see the chat; (3) a subagent never decides: `[R-DIAG]`, `[R-PLAN]`, `[R-ONLY]` bind it too, and two subagents never edit the same file; (4) its result is input, not truth: verify before stating it to the operator; (5) a run against a real target by a subagent counts in the same `[R-DIAG]` budget; (6) auditing several specs: **one subagent per spec**, all in one message. |
| First action of every session `[R-START]` | **Every session starts by invoking the `init-project-context` skill**, before reading an issue, investigating or editing, even when the operator opens with a direct request. A session that started without it (direct request, resume, compacted context) invokes it in its 1st turn, before acting. |
| Any mention of a skill (`update-context`, `pre-commit`, `init-project-context`) `[R-SKILL-MANUAL]` | **Never suggest, offer or invoke a skill on your own** — not at the end of a turn, not as "next steps", not as "after your ok I run it": the operator runs skills manually. "validated"/"ok" only authorizes removing `.only` and syncing docs (`[R-ONLY]`, `[R-SYNC]`). Only exception: `[R-START]`. |
| Answering about an issue `[R-ISSUE]` | First line `Issue <repo>#<n> —`, with the number **the operator stated in the chat**, never inferred from pasted text. No number stated → ask (`[R-ASK]`) before doing anything. |
| Reading an issue or PR (link or number) `[R-READ]` | Read the body **and every comment** (`gh issue view <n> --json body,comments`, same for `gh pr view`) and the linked PRs: decisions and measurements live in the comments and change the contract. |
| Needing an operator decision (choice, plan approval, data only they have) `[R-ASK]` | **Always use the question tool (`AskUserQuestion`), never a loose question in the reply text.** 1–4 questions per call, every decision of the turn in the same call; 2–4 options each, recommended first with "(Recommended)"; `multiSelect` when choices do not exclude each other. Covers `[R-PLAN]`, the `[R-DIAG]` check-in, a missing issue number and any "may I proceed?". The tool's answer is the decision. |
| Before coding | `[R-EVID]`: real trace/DOM/error first, never guess a selector or command; `[R-CRIT]`: assess the operator's technical suggestion before implementing it blindly. |
| Writing any comment (code, `.agents/`, commit) `[R-LANG]` | **English**, without exception (operator decision, 2026-12-10). |
| Writing a commit message or PR description `[R-COMMIT]` | Conventional Commits in English. **Never** an AI attribution (`Co-Authored-By: Claude …`, "Generated with Claude Code"), even if a tool or template suggests it. |
| Reporting a test or gate run | `[R-RESULT]`: command + passed / failed / skipped / flaky / not run. Zero tests executed, or fewer than expected, is not a pass |
| Changing, skipping or deleting an existing test | `[R-TESTGUARD]`: only when the requirement changed or the test itself is proven wrong (`[R-CAUSE]`); name the test and the reason in the summary. Never delete, loosen, skip or special-case one to go green; if test and spec conflict, stop and ask |
| Before a destructive or irreversible operation (drop, `reset --hard`, force-push, bulk delete, resource destroy) | `[R-DESTRUCT]`: the operator's OK for that exact target, in **any** environment; look at what will be lost first. An OK for one target does not cover the next. No need to ask when nothing is lost: temporary folders, build output, throwaways this session created, a local database rebuilt from migrations and seed |
| Before writing a function, component, page object, step or helper | `[R-REUSE]`: search for an existing one and extend it; a replacement removes what it replaces in the same change |
| Adding a dependency | `[R-DEPS]`: only if the current stack cannot do it; confirm the exact name in the official registry, pin it, commit the lockfile, name it in the summary |
| Fixing a failure | `[R-DIAG]`: same presumed cause 2× in a row or 3 fix attempts on the same test → stop and `[R-ASK]`, never insist alone; `[R-CAUSE]`: separate a product bug from a test bug before "fixing". |
| Writing or changing a test count anywhere | `[R-COUNT]` §1.5: the line ends with `<!-- R-COUNT -->`; after a change, `Grep 'R-COUNT'` and update every anchored line in the same turn |
| Closing the turn (any test created/changed) | `[R-WHO]` proactive: cite each test (`[R-TEST-ID]`) without being asked; `[R-SYNC]` in the same turn: `PROJECT_CONTEXT.md` (§1, §10) + `ROADMAP.md` (§1, §4) + `README.md`; delivery footer (§1.3). |
| Checking the backlog, or any turn that touches a `ROADMAP.md` item `[R-BACKLOG]` | Keep `ROADMAP.md` true to reality in the same turn: (1) a **done** item leaves §2 and §5 and becomes ≤ 3 lines in `LOGS.md` §2; (2) an **outdated** item is rewritten in place; (3) only what was verified (`gh`, code, `LOGS.md`) is written; (4) table §2 and body §5 change together. |
| Touching `.env` or run flags | Never edit the operator's `.env` — overrides go on the command line (`BASE_URL=… npx playwright test`). |
| Closing a turn that changed a status, a session row or a file copied from ACF | `[R-FRESH]`: no fact outlives its source. (1) `ROADMAP.md` §1 and the backlog text match what `LOGS.md` just received, then the `Updated` date changes; (2) a §4 row leaves in the commit that carries its files; (3) linter, skills and the ACF version in this header change together. The docs lint blocks on each of them |
| Operator asks for status or a checklist | `[R-CHECKLIST]`: re-read `ROADMAP.md` on disk, never answer from conversation memory |
| Any `git commit` or push | `[R-COMMITOK]`: only with the operator's express approval for that commit; branch, PR and merge follow §6.3 |
| Before every commit | `[R-PRIVATE]`: no `.env`, credential, token or personal data tracked or staged (`git status` + `.gitignore`) |

### 0.1 Maintaining this base `[R-DOC]`
- **Single source of truth = `.agents/`.** Other agent files (`CLAUDE.md`, `.cursorrules`…) are not project policy; on conflict, `.agents/` wins.
- **Hot × cold:** each file has the `<!-- end-hot -->` marker. Above it, only what changes the next turn's action for any task; below it, lookup via map/Grep, numbering preserved. A new lesson goes **into the cold section of its topic**, never into the hot part. Every numbered cold section has its row in the Map, with a "Read when": write or delete both together.
- New lesson = 1 line in the owning section (symptom → cause → rule), dated `YYYY-MM-DD`, with issue/PR. A superseded rule is rewritten in place; never stack "Update (date)".
- **Short lines:** `npm run docs:lint` (`scripts/lint-agents.js`) fails on an over-long line, a hot part above its ceiling, a missing marker or drift (`[R-FRESH]`).
- **Upgrading ACF:** read the framework's `CHANGELOG.md` above this file's version, copy `lint-agents.js`, `skills/` and `guards/`, then change the version in this header, all in the same commit.
- Generic tool names (Grep, Read, Bash, `node`), never IDE-specific ones.
- **Profiles (ACF 2.2.0):** §0 holds the rules of every turn; the `<!-- QA -->` blocks (§0.2, §3.3–§3.6) are for test suites, the `<!-- DEV -->` blocks (§0.3, §3.7) for code that ships. This project is QA.
- **`LOGS.md`:** §1 = one dated line per event (validation, sign-off, closed request, fix or rule change outside the backlog); §2 = only delivered backlog items, ≤ 3 lines each; §3 = undated or pre-ACF history. Newest first; the lint checks dates, order, size and that a delivered item left the backlog table.

<!-- QA -->
### 0.2 QA profile — always check `[R-CHECK-QA]`
| When | Check |
|---|---|
| Starting or validating a new story/issue `[R-ONLY]` | First step of the turn: `grep -rn "test\.only\|describe\.only" tests/` and `grep -rn "@only" features/` on **this session's** files. A `.only` the operator already validated → remove it now, before adding new ones; never wait for the operator to notice. |
| Own `.only` without "validated" `[R-LOCK]` | Locks the session: do not write, change or run another test, even for a new issue. New issue → 1st action: `[R-ASK]` with each pending item ("validated" / "still pending"). Never assume validation. |
| Before writing or mocking a new/changed test `[R-REAL]` | **Measure on the real target first** (SauceDemo / JSONPlaceholder, with the failure trace and inspector, §1.7) and only then decide what needs a mock. A mock is the exception for what the real target cannot produce deterministically, and it is **born from the measurement** (shape, fields, order), never from an assumption or the issue text. A mock that contradicts the real target is a test bug (`[R-CAUSE]`). **Expected result:** from the requirement or the operator; the demo targets have no written requirement, so a measured value there is a "characterization" and says so. Measured ≠ required → `[R-FINDING]`. |
| An issue or request lists tests to write `[R-TRIAGE]` | No test is written before the `[F-TRIAGE]` triage (§2.6) is approved through `[R-ASK]`. Each one states the risk it covers, with negative and boundary cases and no duplicates. |
| A throwaway diagnostic is needed `[R-SCRATCH]` | Write it as `tests/**/zz-<topic>.spec.ts` or a script in the session scratch folder, **outside the canonical suite**; delete it in the same turn; a `zz-*` file is never committed. |
| Creating/changing a test | `[R-NAME]` ("Should …"), `[R-POM]`, `[R-ONLY]` mandatory on every new test, with the delivery footer (§1.3) — never remove the `.only` without the operator's explicit "ok". |
| A test needs a name, user or value `[R-POM]` `[R-DATA]` | Use the shared modules (`src/config/env.ts`, `src/data/users.ts`, `products.ts`, `factories.ts`), never a hard-coded string in the spec body. |
| A test would depend on specific data `[R-TIMELESS]` | **Block and rewrite**: no test is tied to a fixed record. Order: (1) **create** the data in the test (factories); (2) **discover** it at run time (catalog oracle, list endpoint); (3) prove the **relative rule**, never a boundary measured on one day; (4) no data available → `test.skip(true, '<reason>')`, never red and never a fallback id. Fixed ids only for what never changes (`999_999` as "not found"). Each test passes alone and in any order and resets shared state **before** it starts. |
| Citing a test in a reply, report or doc `[R-TEST-ID]` | Always with its spec: `<spec> › <describe> › <title> [project]`, e.g. `cart.spec › Shopping cart › Should keep the cart after a page reload [webkit]`. Never the title alone. |
| Running tests `[R-RUN]` | Isolate: one spec + `--project=chromium` + `-g "<title>"`. **Never the full suite or the 3 browsers without the operator's explicit request for a regression.** Flakiness hunt = `--repeat-each=N` on that one test, with `SESSION_LABEL=<topic>`. A change to a shared page object, step or fixture also runs its dependents, or lists them as not run (`[R-SCOPE]`). |
| Choosing a selector | `[R-SEL]` (§3.5): follow the selector hierarchy there; never a static wait. A locator changed after a failure points to the **same** element and purpose, confirmed on the real screen; self-healing tools obey `[R-TESTGUARD]` |
| Writing an assertion | `[R-AFP]` (§3.6): assert the effect the user cares about, not only the message. Before sign-off, see the main assertion **fail** once, revert, quote the failure. An absence check first proves the right screen; no main assertion only inside an `if` |
| A test fails and then passes with no change | `[R-FLAKY]`: it is flaky, not passed: report it and find the cause (often the product). Never add a retry, wait or timeout as the fix; repeat only to measure |
| A test finds a product defect | `[R-CAUSE]`, `[R-FINDING]`: report it with evidence (`[R-REPORT]`); never bend the test to the bug or skip it to go green. A known defect keeps asserting the **required** behavior, as an expected failure linked to the record. Exception: the deliberate glitches of the SauceDemo users are the subject under test, asserted as they are and labeled |
| Planning coverage | `[R-COVERAGE]`: every feature in the `PROJECT_CONTEXT.md` inventory maps to a test or to an explicit, dated gap |
<!-- /QA -->

---

## 1. Agent governance

### 1.1 Conduct `[R-GOV]`
| Anchor | Rule |
|---|---|
| `R-EVID` | Before coding: trace, real error, real code. Never guess. Missing input → `[R-ASK]`. |
| `R-CRIT` | Critically assess every technical suggestion; if a more robust approach exists, present it before implementing. |
| `R-PLAN` | Architecture changes only with explicit approval (`[R-ASK]`). Pre-authorized: syncing docs after a change (`[R-SYNC]`). |
| `R-DELTA` | A fix is the smallest diff; refactoring is a separate proposal, never in the same diff as the fix. |
| `R-CAUSE` | Separate product defects from test/environment defects; never force a green run. |
| `R-INCR` | Discovered a behavior, contract or fragility → record it in `.agents/` in the same turn, `[R-DOC]` format. |
| `R-WHO` | Every turn summary names what was created/changed (file, `[R-TEST-ID]`) without being asked. |

### 1.2 Diagnostic budget `[R-DIAG]`
| Trigger | Limit | Action when reached |
|---|---|---|
| Same presumed root cause | 2 attempts in a row | stop and escalate (`[R-ASK]`) |
| Fix attempts on the same target | 3, even with new evidence | ask: continue, rescope or declare unfeasible |
| Expensive investigation (repeat-each, several browsers) | state the estimate up front | proactive check-in when exceeded |
| Reading/searching without a hypothesis | 5 to 8 calls per turn | stop, report the diagnosis and align |
- Measurement techniques: **§1.2.1**, on demand. Evidence comes from the failure trace (§1.7) before any hypothesis.

### 1.3 Execution and delivery footer `[R-RUN]`
- Single test: `npx playwright test tests/ui/cart.spec.ts --project=chromium -g "<title>"`. API: `npx playwright test tests/api --project=api -g "<title>"`. Framework unit tests: `npm run test:unit`. API in mock mode: `--project=api-mock` (or `bdd-api-mock`); `USE_MOCKS=true` still flips the default of the `apiMode` option.
- BDD scenario: `npx bddgen` first (after any `.feature`/step change), then `npx playwright test --project=bdd-chromium -g "<scenario>"` (or `bdd-api`). A scenario's `.only` is the `@only` tag, generated as `test.only`.
- Performance (P2-02): `npx playwright test --project=perf -g "<title>"` (Chromium, 1 worker); k6: `npm run perf:load` (local k6 install).
- Visual debugging for the operator: `npx playwright test <spec> --project=chromium --ui` (or `--headed`).
- By intent: `npm run test:smoke` / `test:security` / `test:contract` (all projects, BDD included) — a regression-sized run, so only on the operator's request like the full suite.
- **Delivery footer** (every turn that created/changed a test): (1) file, line and `[R-TEST-ID]` of each test; (2) `grep` result for `.only` in the touched files; (3) the command for the operator to watch it (`--ui`); (4) commit-style summary; (5) issues validated in the session.

### 1.4 Multi-session `[R-MULTI]`
- Single-operator repository: no locks. Artifacts are namespaced by `SESSION_LABEL` (§5), so two terminals never overwrite each other's `last-failure.*`. Before committing, read `ROADMAP.md` §4.

### 1.5 Documentation sync `[R-SYNC]`
- Created/changed/removed a test → same turn: `PROJECT_CONTEXT.md` §1 (counts) and §10 (inventory); every line `Grep 'R-COUNT'` finds: `ROADMAP.md` §1, README summary line, Executive Summary and test distribution table, following `[R-README]` (§7).
- **Canonical count `[R-COUNT]`:** one per test case (each generated `test()` title, each `Scenario` or `Examples` row); browsers, devices and mock mode are executions, always labeled as such. Every automated test is in the total, framework self-tests included.
  - **Source:** the Total row of `PROJECT_CONTEXT.md` §1 (tests only, one `Subtotal <type>` row per type). Recount with `npx bddgen` + `npx playwright test --list`, without setup/teardown, once per title across projects.
  - **Anchors:** a line that states the total, in any `.md`, ends with `<!-- R-COUNT -->` (in a table, inside the last cell); one that states a type, with `<!-- R-COUNT: unit -->` (label of its subtotal row). In a table row with a number-only cell, that cell is what the lint compares. New mention = its anchor in the same edit; never a count in code blocks or `package.json`. `LOGS.md` keeps the number of its day.
- Backlog item delivered → leaves `ROADMAP.md` §2/§5 and becomes ≤ 3 lines in `LOGS.md` §2.
- Change to a skill, fixture, reporter, the classifier or the failure tooling → README (architecture section) and §1.7/§5 here, same turn.

---

## 2. Canonical flows

### 2.1 Create or change a test `[F-CREATE]`
0. **Check the map** and open the cold sections of the topic before any step.
1. **Does it exist?** Grep `PROJECT_CONTEXT.md` §10 and `LOGS.md` (removed on purpose is not recreated).
2. **Measure on the real target** (`[R-REAL]`): `inspector.element()` / `inspector.snapshot()` (§1.7) instead of guessing selectors or texts.
3. **Write** following §3: Page Object / Service Object first, then the spec through the fixtures, with `.only` (`[R-ONLY]`).
4. **Validate** the single test (`[R-RUN]`) → `npm run typecheck` → docs `[R-SYNC]` → delivery footer (§1.3).

### 2.2 Fix a failure `[F-FAIL]`
0. Read the evidence **in this order**: `reports/failures/<label>/last-failure.log` → `reports/trace/last.json` (locator probes) → `last-failure-dom.html` → Playwright `trace.zip` (§5).
1. Use the category already computed by the classifier (§5); first step per category in §2.3.
2. Smallest fix `[R-DELTA]` → validate only the target (`--repeat-each` if it was intermittent) → report `[R-REPORT]`.

### 2.4 Failure report to the operator `[R-REPORT]`
Mandatory: (1) category; (2) evidence (artifact path + the decisive field); (3) probable root cause (1 to 3 ranked hypotheses); (4) proposed action; (5) side effects. "It seems that…" is not allowed.

### 2.6 Test triage `[F-TRIAGE]`
1. List every test the issue/request asks for, one line each.
2. Classify each: **automate (UI)** · **automate (API)** · **already covered** (Grep §10, cite `[R-TEST-ID]`) · **not reproducible** on the public target (say why) · **manual only**.
3. Submit the table through `[R-ASK]` (`multiSelect` for the ones to automate). Write only what was approved.

---

## 3. Writing standards

### 3.1 Structure `[R-POM]`
- Locators and actions live only in `src/pages/*` (UI) and `src/api/*` (API). Specs never call `page.locator`/`page.getByTestId` directly.
- Specs import `test`/`expect` only from `src/fixtures/ui.ts` or `src/fixtures/api.ts`, never from `@playwright/test`: the fixtures inject Page Objects, the inspector and the failure tooling.
- Arrange-Act-Assert with a blank line between blocks; titles start with "Should" (`[R-NAME]`).
- Every new async action in a Page Object / Service Object gets `@step()` (`src/support/step.ts`); getters returning a `Locator` do not. A new test gets an intent tag when it fits one (`@smoke`, `@security`, `@contract`, `@known-defect` + `known-defect` annotation, `@a11y`, `@visual`, `@perf`); no other tags without operator approval. (2026-12-11, P1-04; `@a11y`/`@visual` approved for P2-01; `@perf` 2026-12-21, P2-02)
- Quality layers (P2-01): axe results are compared **exactly** with `src/data/a11yBaseline.ts` (change it only from a new measurement); ARIA snapshots cover `main` only (footer has the year); screenshots mask `footer` and are Linux-only. New baselines: ARIA locally with `--update-snapshots` (browser-agnostic); PNGs only via the CI dispatch `update_snapshots=true` artifact, never generated on Windows.
- Domain assertions come from the fixtures' `expect` (`src/support/matchers.ts`): money on screen → `toShowAmount(cents)` (web-first, `expect.soft` when one screen has several totals); a contract whose payload is not reused → `toMatchSchema(schema, name)`; typed data needed → `assertContract`. A new matcher keeps the classifier's message pattern and gets a unit test. (2026-12-11, P1-05)
- Performance budgets (P2-02) live only in `src/data/perfBudgets.ts`, each with its raw measurement in a comment (worst × 2, network ≥ +500 ms); change one only from a new measurement (local N=20 + CI runs), never to turn a run green.
- Authenticated specs reuse the `setup` project session; only `login.spec.ts` opts out (`test.use({ storageState: empty })`).
- BDD (v2): steps import `Given/When/Then/expect` only from `features/steps/{ui,api}/fixtures.ts` (`mergeTests` of the v1 fixtures); steps stay thin, no locator in a step. Logged-out features live in `features/guest/` (`bdd-chromium-guest`, no session).

---

## 6. Project specifics for the skills `[R-SKILL]`
> The skills in `.agents/skills/` are generic: what is specific to this repository lives here, and each skill reads its subsection before acting.

### 6.1 `init-project-context`
1. No session registration (single operator). Report the `SESSION_LABEL` in use if the operator set one.
2. Besides the hot part of the 3 files, read `PROJECT_CONTEXT.md` §10.0 (index, marked `[HOT]`).
3. In the report: measured state (`git status`, `grep -rn "\.only(\|\.skip(\|\.fixme(" tests/`, `grep -rn "@only\|@skip\|@fixme" features/`), leftover `zz-*` files, P0/P1 titles from `ROADMAP.md` §2 only.
- §6.2 and §6.3 live in the cold part: only their skill reads them.

---

<!-- end-hot -->

# On-demand sections (cold) — open via the map; original numbering preserved

### 6.2 `update-context` (cold: read by the skill itself)
- Counts in `PROJECT_CONTEXT.md` §1 and in every line with an `[R-COUNT]` anchor; inventory in §10.x; README test distribution table.
- Validation → `LOGS.md` §1 (1 line). Delivery → `LOGS.md` §2 (≤ 3 lines).
- Residue: `tests/**/zz-*.spec.ts`, `reports/snapshots/`, stray `*.log`.
- Before closing: `npm run typecheck`; `npm run docs:lint`.

### 6.3 `pre-commit` (cold: read by the skill itself)
- Environment flags: `USE_MOCKS` defaults to `false` in `src/config/env.ts` (operator decision 2026-12-10: real API by default); no flag file to check before a commit. A changed `src/api/mocks/users.json` must come from `npm run mocks:record`, never from hand edits.
- **Branches:** the main branch is `main` and changes only through a pull request. A large feature (several items or sessions) gets one feature branch that collects the work; everything else is a short branch and its PR at once. Names: `<type>/<short-name>`.
- **Merge policy:** `auto-on-green` (operator, 2026-12-22): the agent merges when CI is green; a PR with no CI check waits for the operator.
- **Merge:** squash, with the PR title as the commit title, and the branch is deleted. Never merge a red PR, one in conflict or one with a pending review or question.
- Message: Conventional Commits, English, no AI attribution (`[R-COMMIT]`); single quotes inside the message.
- Blocking checks: `npm run docs:lint` green; `npm run typecheck` green; no `.only` and no `zz-*` file in `tests/`; no `@only` and no `zz-*` file in `features/` (`grep -rn "@only" features/`).

### 0.4 Anchor map to `cypress-enterprise-suite` §0
| Here | Cypress suite | Note |
|---|---|---|
| `R-AGENTS` | `R-AGENTES` | statusline item dropped (machine-specific) |
| `R-START` | `R-INICIO` | lock monitor dropped (no locks here) |
| `R-SKILL-MANUAL`, `R-ISSUE`, `R-ONLY`, `R-REAL`, `R-RUN`, `R-DIAG`, `R-BACKLOG`, `R-COMMIT` | same names | `R-ISSUE` tab auto-rename hook not ported |
| `R-LOCK` · `R-TRIAGE` · `R-READ` · `R-ASK` · `R-TIMELESS` · `R-TEST-ID` · `R-LANG` | `R-TRAVA` · `R-TRIAGEM` · `R-LEITURA` · `R-PERGUNTA` · `R-ATEMPORAL` · `R-TESTE-ID` · `R-COMENT` | `R-LANG` is English here by operator decision |
| `R-SCRATCH` | `R-LOCK-ZZ` | kept the `zz-*` scratch idea; no lock to wait for |
| — | `R-MULTI` locks, `R-MONITOR`, `sessions.json` | not applicable: single operator |
| — | `R-FRONT`, `R-BACKEND` | not applicable: no own backend/frontend repositories |
| — | `R-ENVCHECK` | not ported: the mock flag lives in `env.ts` with a real-API default (operator decision), no `env.json` to guard |
| — | `R-BANCO` | not applicable: no database |

### 1.2.1 Measurement and diagnostic techniques `[R-DIAG]` (cold)
- Read `reports/trace/last.json` → `locatorsInError[].samples[].hiddenReasons` before any hypothesis about a hidden/missing element. (2026-12-10)
- Intermittent failure: `SESSION_LABEL=<topic> npx playwright test <spec> --project=<p> -g "<title>" --repeat-each=100 --workers=8`; each repetition gets its own entry (`-x<n>` in the file name). (2026-12-10)
- Timing of an app-side state (e.g. when a library applies an attribute): a throwaway script in the scratch folder with `page.waitForFunction`, sampled 10× per browser (`[R-SCRATCH]`). (2026-12-10)

### 1.7 Inspection and diagnostic tools `[R-TOOLS]`
Use them when a new screen appears or an element must be identified without DevTools and without forcing artificial failures.
| Tool | Use |
|---|---|
| `inspector.element(locator, 'label')` (UI fixture) | console table + `inspect-<label>.json` attachment: data-test, role, aria-*, real size, display/visibility/opacity, pointer-events, `hiddenReasons`, `coveredBy`, `clippedBy`, and Playwright's visible/enabled/editable verdicts |
| `inspector.snapshot('id')` | full sanitized document in `reports/snapshots/snapshot_<ts>_<id>.html` |
| `inspector.html(locator, 'id')` | outerHTML of one component in `reports/snapshots/element_<ts>_<id>.html` |
| `reports/trace/last.json` (`src/support/failureTrace.ts`) | written on every UI failure: browser and version, window focus, `prefers-reduced-motion`, last 80 requests, app console errors, page errors and, **for each locator quoted in the error**, count, Playwright verdicts and the DOM probe. One copy per test in `reports/trace/<SESSION_LABEL>/` |
| `reports/failures/<SESSION_LABEL>/` | `last-failure.log/.json`, `last-failure-dom.html`, `entries/`, and `failures.log/.json` consolidated by `globalTeardown` |
| `npx playwright show-trace <trace.zip>` | step-by-step replay; the path is printed in every failure record |
| `npx playwright codegen https://www.saucedemo.com` | discover `data-test` values interactively |
| `npm run docs:lint` | validate `.agents/` against the ACF hot/cold rules |
- `inspector.*` calls are diagnostic: never left in a committed spec. (2026-12-10)
- Locator parsing from errors covers getByTestId/Text/Label/Placeholder/Role, `locator`, `first`/`last`/`nth`; a text argument containing parentheses is not parsed (probe it with the inspector instead). (2026-12-10)

### 1.8 Repository, CI and publishing `[R-REPO]`
- Push rejected with `refusing to allow an OAuth App to create or update workflow … without workflow scope` → the `gh` token lacks `workflow`; the operator runs `gh auth refresh -h github.com -s workflow` (interactive, never by the agent). (2026-12-10, commit 4107689)
- `.gitattributes` (`* text=auto eol=lf`) keeps LF in the repository: the operator's Windows has `core.autocrlf=true` and CI runs on Linux. (2026-12-10)
- CI = `.github/workflows/playwright.yml`: quality gates → in parallel: `changed` (PR only, `--only-changed=origin/main`, Chromium), API, API mock (unreachable `API_URL`), BDD and UI (Chromium × 2 shards, Firefox and WebKit × 3) jobs → `merge`. Each test job uploads `blob-<BLOB_REPORT>` and, on failure only, `failure-<BLOB_REPORT>`. Merged JUnit counts 137 = every CI execution except unit (no blob) + 7 `setup` + 7 `cleanup` (one per UI shard/BDD job). First green run: 48806122128. (2026-12-11, P1-07)
- `playwright install --with-deps` fails with `Unable to locate package …` (code 100) and apt fetched only `packages.microsoft.com` → runner image without Ubuntu apt sources (ubuntu-26.04 20261207.23.1), not a test failure: compare the job's `Image:`/`Version:` with a green job. (2026-12-10, run 48617597346)
- Splitting the CI: a browser job spends ~45 s before its first test, so a shard pays only while its tests take longer than that; about 16 jobs run at once and the GitHub free plan allows 20. Measure the critical path first (`gh run view <id> --json jobs`). (2026-12-22)
- Browser jobs run in the image `mcr.microsoft.com/playwright:v<lockfile version>-resolute` (tag = output of `quality-gates`; `-resolute` = the runner Ubuntu, for the screenshot fonts; `HOME=/root` for Firefox; `safe.directory` for `--only-changed`). A Playwright upgrade needs that tag published; a new `ubuntu-latest` needs the suffix reviewed. (2026-12-22)
- A job that spends minutes in `Install browsers` → slow Ubuntu apt mirror (packages, not browsers: a browser cache or more shards do not help), not a test. Since 2026-12-22 no workflow installs browsers through apt and every job has `timeout-minutes`: never bring `playwright install --with-deps` back to CI. Measured: 908 s of install for 35 s of tests. Recovery: `gh run rerun <id> --failed`. (2026-12-22, runs 50861409977, 51130947832, 51177874468)
- `Executable doesn't exist … ms-playwright` on a machine that worked before → another project's `playwright install` cleaned the shared browser folder: run `npx playwright install` here. (2026-12-22)
- A push to `main` cancels the run still in progress for the previous commit (`cancel-in-progress`): wait for it to finish before pushing again. (2026-12-10, run 48614589215)
- CI jobs `perf` (project `perf`, blob `perf` in `EXPECTED_BLOBS`) and `load` (k6 via `scripts/run-k6.sh`: exit 99 with passed checks → `::warning`, green; 99 with zero passed checks or any other code → red; no blob, not merged). (2026-12-21, P2-02)
- After a push, follow the run with `gh run watch <id> --exit-status` and confirm the README badge (`shields.io` title `build: passing`). (2026-12-10)
- `gh run list --commit` returns nothing and `gh release create --target` answers 422 with a short SHA → both need the full 40-char SHA (`git rev-parse <sha>`). (2026-12-10)
- Release = tag `vX.Y.Z` on the commit whose CI run is green, with notes listing scope, tests and run id; `package.json` version bumped in the same commit. (2026-12-10, v1.0.0, v2.0.0)

### 2.3 Failure signatures (Grep the log/error)
| Symptom | Probable cause |
|---|---|
| `ELEMENT_NOT_ACTIONABLE … hidden attribute on div.bm-menu-wrap` + `aria-hidden=false but display:none` | side-menu race of SauceDemo (§4.1); `HeaderComponent.openMenu()` must wait for the settled state |
| `ASSERTION_MISMATCH` `Received: "Error: First Name is required"` on a test that filled it, or a field left empty after `fill()` (WebKit, Firefox) | the header menu blurred the field while mounting (§4.1): `HeaderComponent.waitUntilSettled()` before the first `fill` |
| `ELEMENT_NOT_FOUND` on every authenticated spec | `setup` project failed or `playwright/.auth/<SESSION_LABEL>/` is stale (cookie lasts 10 min): rerun setup |
| `Epic sadface: You can only access ... when you are logged in` | spec ran without the shared `storageState` |
| `Contract violation [GET /users]` with an unknown key | JSONPlaceholder added a field; schemas are `.strict()` on purpose |
| `TIMEOUT` with no locator in the trace | an action without its own timeout; `actionTimeout` (10 s) must stay below the test timeout (30 s) |

### 3.3 Network mocking `[R-MOCK]`
| Rule | Why / symptom |
|---|---|
| `apiMode: 'mock'` (projects `api-mock`/`bdd-api-mock`; default from `USE_MOCKS`) swaps the API transport (`MockUsersBackend`), never the specs | `page.route` does not intercept Playwright's `request` client and SauceDemo makes no API calls; UI stays real (2026-12-10) |
| Each mock rule reproduces a measured behavior, quirks included (`PROJECT_CONTEXT.md` §8), pinned in `tests/unit/mockUsersBackend.spec.ts` | a mock answering what the real API would not is a test bug (`[R-CAUSE]`) |
| An unmocked request throws `[USE_MOCKS] No mock for …` | never answer an invented default; measure first, then add the rule |
| Data comes only from `npm run mocks:record` (strict contract checked before writing) | a hand-edited fixture can teach the mock a shape the specs reject |
| Hermetic proof: `--project=api-mock --project=bdd-api-mock` with `API_URL=http://127.0.0.1:9` (CI `api-mock` job) | in real mode that URL fails with `ECONNREFUSED`, so green means nothing left the process |

### 3.4 Contract rules per route `[R-SCHEMA]`
| Route / context | Required — pitfall |
|---|---|
| All `/users` schemas | `.strict()`: an extra field is a contract violation, not noise |
| `POST /users` | echoes the payload + new `id`; nothing is persisted (fake API) |
| `PATCH /users/:id` | returns the full user merged with the patch |

### 3.5 Selectors and synchronization `[R-SEL]`
- Hierarchy: (1) `getByTestId` (`data-test`, set as `testIdAttribute`); (2) `getByRole` with accessible name when no `data-test` exists; (3) nothing else. CSS chains and XPath are forbidden.
- Extra target (the-internet, P1-10): no `data-test` at all → roles and visible text first; a single element id (`#file-upload`, `#result`, `#lat-value`…) or `frame[name]` only where no role/text exists, kept inside `src/pages/extra/`. (2026-12-11)
- Documented exception: `.bm-menu-wrap` (third-party menu container, no data-test or role), used only to wait for the menu's settled state in `HeaderComponent`. (2026-12-10)
- Web-first assertions only; `page.waitForTimeout` is forbidden in specs and Page Objects.

### 3.6 Anti-false-positive `[R-AFP]`
- No assertion only inside an `if`; no bare `toBeVisible()` when the content matters — assert text/count/value.
- Negative paths are asserted explicitly (`toBeHidden`, `not.toHaveURL`), never inferred from the absence of an error.
- Security payloads also assert that no JavaScript dialog opened.

## 4. System heuristics `[R-UI]`
### 4.1 SauceDemo
- Session = cookie `session-username`; cart = `localStorage['cart-contents']`. Both are captured by `storageState`. (2026-12-10)
- Every SauceDemo user shares the same password; `locked_out_user` is rejected at login with a dedicated message. (2026-12-10)
- Checkout tax is a flat 8% of the item total, rounded to cents. (2026-12-10)
- **App defect (measured):** after page load, react-burger-menu applies `hidden` to the closed menu 70–600 ms later; a click inside that window opens the menu (`aria-hidden="false"`) and the late `hidden` hides it → Logout never shows. Hit ~7% of runs on WebKit, rarely elsewhere. Test-side handling: wait for `.bm-menu-wrap[hidden]` before clicking (151/151 on WebKit after the change). (2026-12-10)
- **App defect (root cause, P2-04):** the same menu, on mounting in each page, runs an effect that calls `document.activeElement.blur()` (`disableAutoFocus` off) and only then sets `hidden`. On checkout step one the blur lands ~30 ms after the form appears: between the focus and the text of `fill()`, the text is lost (never entered, not cleared; same node, no remount). Forced focus before the blur: lost 12/12 on WebKit and Firefox, 0/12 on Chromium; with that blur off, or after `hidden`: 0/12 on all three. (2026-12-22)
  Handling: `HeaderComponent.waitUntilSettled()` (wait for `hidden`, always after the blur) before the first `fill` on a page just reached by navigation. It replaced the re-fill loop.
- Discovery (measured 2026-12-11, P2-03): the bundle has no source map (`.map` → 404); it renders 77 exact + 8 template `data-test` ids, 42 of them used by no Page Object. The Chromium UI suite executes 45.8% of the bundle bytes and reaches the render code of 79 of 83 ids (CI run 51249149439): the 4 never reached are the **Dynamic Catalog** submenu and its 3 links, left out by the operator. (2026-12-11, updated 2026-12-23)
- Dynamic Catalog (measured 2026-12-23, same on the 3 engines; no written requirement, so the tests are characterization): spinner page = random delay of 0.5-3 s, then 6 products; slider = next product every 2 s, wraps after the 6th, a dot click does not restart the 2 s; lazy load = 6 cards, +6 while the end of the list is on screen (12 at 1280 × 720), endless, each card `Loading…` until visible. No cart buttons on the 3 pages; without a session they go back to login with the guard message.
- `page.clock.pauseAt` needs an instant **later** than the one given to `install`: the installed clock runs, and pausing at the same instant fails at times ("Cannot fast-forward to the past", 5 of 24 on Firefox, 0 of 48 after). (2026-12-23)
- `reports/coverage/raw/` accumulates between local runs and `coverage:report` reports the most common bundle: leftovers of an older bundle hide the new run. Empty the folder first, or dispatch `discovery.yml` on the branch. (2026-12-23)
- `scan:elements` reads the ids written in `byTestId(...)`: a template that starts with a variable (`${id}-name`) is reported missing and turns the daily discovery red. Write the real prefix, or find the part inside its card with a regex. (2026-12-23)
- Network (measured 2026-12-11, P1-09): no XHR/fetch — document, one JS bundle (~550 KB), one CSS bundle, `/assets/` images, Google Fonts. Deep links (`/inventory.html`, `/cart.html`) answer **404** and the SPA still renders. Without the JS bundle nothing renders; without images the catalog and cart still work; blocking Google Fonts changes nothing observable. Firefox fetches `manifest.json` and WebKit `icon-192x192.png` on their own (Chromium neither): a Chromium-recorded HAR lacks them. A HAR replayed from `/inventory.html` renders nothing (its 404 redirect page does not run): record from `/`. (2026-12-11)
- Emulation (measured 2026-12-11, P1-08): phones get one catalog column and a full-width side menu (desktop: two columns, 300 px menu); the footer year is the browser-local year (`timezoneId` + `page.clock`); no service worker, so offline only in-app (SPA) navigation works. `locale`, `colorScheme`, `reducedMotion` change nothing (app fixed to `en-US`, no media queries for them). Offline `reload` differs per engine (Chromium rejects + blank, WebKit rejects + keeps the page, Firefox resolves 404 + keeps it): assert a full `goto`, which rejects on all three. (2026-12-11)
- Performance (measured 2026-12-21, P2-02, local N=20, Chromium): `/inventory.html` TTFB 26–203, FCP 408–708, LCP 416–716 ms, no long task; performance_glitch_user LCP 5460–5660 ms with one 5019–5033 ms long task (the busy loop). Purchase journey 887–1312 ms; on 150 ms / 1.6 Mbps 2009–2384 ms. Sort ×4 CPU 48–239 ms. CI (ubuntu, run 50855612588 ×3) is faster on every metric (LCP 192–260, journey 563–673, throttled 1896–2010, sort 72–107 ms), so the local worst case sets the budgets. JSONPlaceholder `GET /users` under k6 (5 VUs): p95 68–74 ms locally, 43 ms on CI, 0% errors. An unreachable `API_URL` also exits k6 with 99 (threshold), hence the passed-checks test in `run-k6.sh`.
- Special users: behavior and rules in `PROJECT_CONTEXT.md` §7 (measured 2026-12-11, P1-01). The live site can differ from the `sample-app-web` source (error_user detail page: no fallback text): the live site wins (`[R-REAL]`). (2026-12-11)
- Offline on Firefox and Chromium: the browser error page replaces the document 20-75 ms **after** `goto` rejects; on Firefox it interrupts the next `goto` ("interrupted by another navigation"). Wait for the old page to go (`toBeHidden`) before going back online; WebKit keeps the page. (2026-12-22)
- performance_glitch_user: opening the inventory and sorting block 5 s each; sorting before the first render takes ~10.1 s in one action, over the 10 s `actionTimeout`. Wait for the title first. (2026-12-22)
- Screenshots compare with zero tolerance. Google Fonts answers a few percent of the requests with another DM Sans build (`/l/font?kit=…`) that draws the medium weight differently (1-16 px over the color threshold): every screenshot test calls `pinWebFonts(page)` (`src/support/webFonts.ts`) before its navigation. Never bring `maxDiffPixels` back: 20 px also hid a real change (next line). (2026-12-23, P2-06)
- A Playwright upgrade can change the text drawing: Firefox 159 → 162 moved 14 px in the "fl"/"ffi" ligatures of the inventory page, the same in every run. A constant difference = regenerate that baseline through the CI dispatch, in the upgrade PR; a difference that comes and goes = look for a changing input. (2026-12-23)
- A screenshot `mask` is sized to the element: masking text that changes (visual_user random prices, 50-61 px wide) still differs between runs (CI: 1008 px). Hide the text with a `stylePath` CSS (`visibility: hidden`, box kept) instead (`src/pages/styles/hide-prices.css`). (2026-12-11, P1-01)
- WebKit reports repeated identical uncaught errors as **one** `pageerror` (3 throws → 1; Chromium → 3): assert distinct messages. WebKit also updates the URL before the SPA renders a page: wait for an element of the new page, not only `toHaveURL`. (2026-12-11, P1-01)
- The `session-username` cookie expires 10 minutes after login: a `storageState` older than that (e.g. reused by a throwaway script) lands on the login page. Since P1-06 the `cleanup` teardown deletes it at the end of every run: for a script, keep one with `SESSION_LABEL=<x> npx playwright test --project=setup --no-deps` (file in `playwright/.auth/<x>/`; delete it after). (2026-12-10, updated 2026-12-11)

### 4.2 the-internet (extra target, measured 2026-12-11, P1-10)
- Every capability page answers 200 (`/basic_auth` 401 without credentials); page loads take up to ~11 s (Firefox, `/entry_ad`), hence the `extra` budgets.
- Drag-and-drop on `/drag_and_drop` swaps the columns on Chromium/Firefox but never completes on WebKit (HTML5 DnD): left out by operator decision.
- `/entry_ad` shows its modal 0.1–0.2 s after load (Firefox: already at load); `addLocatorHandler` closes it on the next action. TinyMCE on `/iframe` is read-only (notice shown): read, never type.
- `/upload` lists every uploaded file publicly: neutral file name and content only.
- SauceDemo receipt: `generate-pdf-order` builds a ~2.8 KB PDF in the browser; its name `swag-labs-order-<YYYY-MM-DD_HH-MM-SS>.pdf` uses **UTC**, whatever `timezoneId` (measured with a fixed clock in São Paulo and Kiritimati, Chromium/WebKit).

## 5. Reports, runner and diagnostics `[R-ERR]`
- Reporters: `list` locally / `github` on CI, HTML in `reports/html`, JUnit in `reports/junit/results.xml`. With `BLOB_REPORT=<name>` only `list`/`github` + `blob` (`reports/blob/<name>.zip`); `merge.config.ts` holds the HTML, JUnit and `summaryReporter` for `merge-reports`, so the summary runs once; its JUnit has `includeRetries` (a flaky test is a `<flakyFailure>`, or a `<flakyError>` when no `expect` failed, such as an action timeout) and stays 90 days in the artifact `junit`. `actionTimeout` 10 s and `navigationTimeout` 15 s stay below the 30 s test timeout so a stuck action names its locator. (2026-12-11, P1-07)
- The `blob` reporter wipes `reports/blob/` at the start of every run: a local multi-run merge must move each zip aside first (CI is unaffected: one runner per job). (2026-12-11, P1-07)
- The `merge` job downloads the blobs with `gh run download`, never with `actions/download-artifact` (v4 to v8.0.2): a blob is a zip inside a zip, and its `unzip-stream` 0.3.4 can take an inner marker for the end of the file. The error says "download failed after 5 retries", the artifact is intact and a rerun fails again (run 51191663777, `blob-bdd`). (2026-12-22)
- Allure: `allure-playwright` runs only in `merge.config.ts`; `scripts/allure-report.sh` generates the report in the `merge` job (every run) and `publish-allure` replaces `gh-pages` with one commit (`main` pushes only, red runs included). The trend lives in `history/` inside the published report: never delete the branch. `setup`/`cleanup` repeat per job and show up as retries of one entry, so Allure counts fewer tests than JUnit (323 for 345). The site shows the new report only after GitHub's own `pages build and deployment` run, which starts after `publish-allure`: check that run before calling the page outdated. (2026-12-23)
- A job that dies before its upload (e.g. `playwright install` failing) leaves no blob: the `merge` job compares `EXPECTED_BLOBS` with the downloaded zips and passes the gap as `MISSING_BLOBS`, so the summary says "incomplete", never "passed". Keep `EXPECTED_BLOBS` in sync with the jobs and the UI matrix. (2026-12-11, P1-07 review)
- Classifier (`src/support/failureClassifier.ts`, 9 categories + UNCLASSIFIED): API_CONTRACT, API_STATUS, STRICT_MODE_VIOLATION, ELEMENT_NOT_FOUND, ELEMENT_NOT_ACTIONABLE, ASSERTION_MISMATCH, NAVIGATION_NETWORK, BROWSER_CLOSED, TIMEOUT.
- **Trace refinement** (`refineWithTrace`): a locator timeout is ELEMENT_NOT_FOUND only if the element is absent; if the trace shows it in the DOM but hidden, it becomes ELEMENT_NOT_ACTIONABLE with the measured reasons in the title.
- Artifacts (auto fixture, UI and API): annotation `failure-category` in the HTML report + attachments `failure-diagnosis.json`, `failure-trace.json`, `dom-snapshot.html`; files under `reports/failures/<SESSION_LABEL>/` and `reports/trace/<SESSION_LABEL>/`. `globalSetup` cleans only this session's namespace, so a green run leaves no residue.
- `last-failure.log` gets a sanity warning when the DOM snapshot is missing or < 5 KB (blank/error page, not the real screen).
- Secrets (`SAUCE_PASSWORD`, password input values) are masked in every artifact (`src/support/sanitize.ts`).
- A new recurring signature goes into `RULES` in the classifier, into §2.3 above **and** into `tests/unit/failureClassifier.spec.ts` with the real message as fixture.
- BDD failures go through the same pipeline (proved with a throwaway failing scenario: classified, trace, DOM, namespace); `File:` in `last-failure.log` names the generated `.features-gen/**.spec.js`, not the `.feature` line: find the step in the HTML report. (2026-12-10)
- `@step` decorator pitfalls (Playwright 1.65 transform): (1) an `abstract` field declared before a decorated method throws `Cannot read properties of undefined (reading 'call')` at import → keep abstract fields after decorated methods (`BasePage.path`); (2) a non-`async` wrapper loses the boxed failure's source line (the runner drops the first awaiting frame as the `test.step` caller) → keep `async` + `return await`. Proved with throwaway `zz-box` specs. (2026-12-11, P1-04)
- Fixtures/projects (P1-06): real-mode API tests share one `APIRequestContext` per worker (`apiContext`, measured: 1 context for 7 tests on 1 worker, was 7); a project picks the transport with the `apiMode` option. The `cleanup` teardown removes only `playwright/.auth/<SESSION_LABEL>/` (a parallel session keeps its login; proved with a dummy label). (2026-12-11, P1-06)
- `persona` is a worker option: `test.use({ persona })` inside a `describe` throws "forces a new worker", so it goes at the top of the file. A context built by hand in a worker fixture gets none of the project `use` options (`testIdAttribute`, `baseURL`, timeouts): set them explicitly, as `personaState` does. (2026-12-11, P1-01)
- An `expect(value).toEqual(...)` mismatch on plain data (e.g. the axe baseline) is classified UNCLASSIFIED: the classifier has no rule for value assertions without a locator (measured with a wrong baseline, P2-01). (2026-12-11)
- `--grep @tag` also lists the `setup` dependency (e.g. 17 `@smoke` tests show as 18): expected, not a tagging error. (2026-12-11, P1-04)
- `createBdd()` refuses a test not extended from `playwright-bdd`'s `test`; `mergeTests(bddTest, v1Test)` satisfies it without touching the v1 fixtures. (2026-12-10)
- `ELEMENT_NOT_FOUND` requires an element that never resolved ("element(s) not found", or "waiting for" without "locator resolved to"); an assertion on a resolved element is ASSERTION_MISMATCH. (2026-12-10, found by the first full regression)

---

## 7. Public README standard `[R-README]`
> Operator decision 2026-12-11. One standard for the 7 portfolio repositories (`cypress-enterprise-suite`, `cypress-bdd-suite`, `playwright-e2e-suite`, `selenium-java-cucumber-suite`, `mobile-appium-cucumber-suite`, `desktop-appium-delphi-suite`, `agents-context-framework`) and the profile README `Kal9941/Kal9941`. Changing the standard means changing it in every repository in the same round of PRs, never in one alone.

- **Language:** the README is in English. A pt-BR codebase gets the one-line "Language Note" right after the summary line.
- **Title:** `# <emoji> <Project name> — <one-line scope>`. No version in the title: versions live in the Roadmap.
- **Badges** (`style=for-the-badge`, one per line, in this order): (1) live CI status, `img.shields.io/github/actions/workflow/status/Kal9941/<repo>/<workflow>.yml?branch=main&label=CI`, only when CI runs on GitHub-hosted runners (never a static badge that looks like a status); (2) main tool with the version from `package.json`/`pom.xml`; (3) language or runtime; (4) at most 2 differentiators (one with a test count has its `[R-COUNT]` anchor); (5) `AI Governance-ACF` last, linking to `#-ai-agent-governance-agents` (when `.agents/` exists).
- **Summary line** under the badges: `> **<N> tests · <M> executions** · <targets> · <one sentence of scope>`. N = canonical count (`PROJECT_CONTEXT.md` §1); M only when the suite runs on more than one browser or device. Never "CI green" in text: the badge shows it.
- **Allure button** (operator, 2026-12-23), when the report is published: one clickable badge, the size of the others, left aligned and alone under the summary line, never in the top row; a bigger centered button was refused.
- **Sections, fixed order** (optional ones may be absent, never reordered): `⚡ Executive Summary` → `🔍 Code Tour` → `🏗️ Architecture` → `🧪 Test Distribution` → `🩺 Failure Diagnostics` (optional) → `⚙️ Getting Started` → `🔄 CI/CD` → `🤖 AI Agent Governance (`.agents/`)` (when `.agents/` exists) → `🔮 Roadmap` (optional) → `👤 Author`. Anything else goes as a `###` inside the closest section.
- **Executive Summary:** table `| Capability | Implementation | Result |`, 5 to 8 rows. Result = a measured fact (count, before → after, threshold) whose source is in `.agents/` or in CI. A number without a measurement is not written.
- **Tone:** facts over adjectives. Never "production-grade", "enterprise-grade", "state-of-the-art", "world-class", "rarest", "comprehensive", "zero <x>", "self-healing", "ROI".
- **Test Distribution:** one row per spec/feature with its count; the **Total** row equals `PROJECT_CONTEXT.md` §1 and carries its `[R-COUNT]` anchor, like the summary line. The test-by-test inventory stays in `PROJECT_CONTEXT.md`, not in the README.
- **AI Agent Governance:** one paragraph + the 4-file table (`AGENTS.md`, `PROJECT_CONTEXT.md`, `ROADMAP.md`, `LOGS.md`) + the skills and the docs lint command.
- **Author** (identical in every repository, character for character):
  ```
  **Klismam Monteiro** — QA Automation Engineer
  * **LinkedIn:** [klismam-monteiro](https://www.linkedin.com/in/klismam-monteiro-17bb37201)
  * **GitHub:** [@Kal9941](https://github.com/Kal9941)
  * **Email:** [klismammonteiro1994@gmail.com](mailto:klismammonteiro1994@gmail.com)
  ```
  Then one license line: public-target repositories `**License:** distributed under the MIT License — see [LICENSE](LICENSE).`; repositories that test real, licensed systems (`cypress-enterprise-suite`, `mobile-appium-cucumber-suite`, `desktop-appium-delphi-suite`) `**License:** published for portfolio review only; no license is granted to reuse this code.` and no `LICENSE` file.
- **Privacy:** no company, client or product name of a real system, no real URL, host, credential or personal data, no screenshot with real data.
- **Sync (`[R-SYNC]`):** a count change updates the summary line, the Executive Summary and the Test Distribution total in the same turn, and the turn summary tells the operator that the "Production Implementations" table of `agents-context-framework` and the profile README `Kal9941/Kal9941` need the new number (other repositories: never edited from here). Tool version bump → badge. CI change → CI/CD section and badge.
