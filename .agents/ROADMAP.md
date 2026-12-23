# ROADMAP.md — Status, Prioritized Backlog and Coordination · playwright-e2e-suite

> **Updated:** 2026-12-23 · **How to read:** hot down to `<!-- end-hot -->` — §1 numbers, §2 backlog table (title + 1 line), §3 pointer, §4 multi-session. Cold: §5 body of each item (`Grep "#### P1-01"`). Validation and delivery history: `LOGS.md`.

## 1. Status
- **173 tests** — login 12 · inventory 5 · cart 6 · checkout 6 · a11y 12 · visual 6 · personas 23 · context 4 · dynamic catalog 5 · mobile 2 · network 5 · extra 13 · perf 5 · API 7 · unit 41 · BDD 21 (same source as `PROJECT_CONTEXT.md` §1) <!-- R-COUNT --> <!-- R-COUNT: mobile --> <!-- R-COUNT: extra --> <!-- R-COUNT: performance --> <!-- R-COUNT: API --> <!-- R-COUNT: unit --> <!-- R-COUNT: BDD -->
  - 351 executions across 3 browsers + 2 phones + extra target + perf + API + unit + BDD (21 `@visual` run on Linux only), +11 in mock mode (`api-mock`, `bdd-api-mock`) = 362.
- Active exceptions (`.only`/`@only`, `.skip`, `.fixme`, intentionally red): none (`@visual` skips off Linux by design).
- Version: **v3.0** delivered (Playwright feature depth, 12 items in 5 phases, `LOGS.md` §2); releases `v1.0.0`, `v2.0.0` and `v3.0.0` on GitHub.
- Next: no version planned; the post-v3 items are in §2.
- **Resume here:** nothing to start now: P2-05 (device farm) waits for 2027-03-10, P2-07 is only watched.

---

## 2. Active prioritized backlog
> One line per item: priority in the ID (`P0` infra/stability · `P1` pending rule/feature · `P2` continuous improvement), title, 1-line summary and where the body is (§5, cold). A delivered item leaves this table and becomes ≤ 3 lines in `LOGS.md` §2.

> **v3 phases** (order of work; a phase starts when the previous one is delivered): **F1** runner foundation · **F2** quality layers · **F3** network and API · **F4** extra target (`the-internet.herokuapp.com`) · **F5** performance and diagnostics.

| ID | v3 | Item | Summary | Detail |
|---|---|---|---|---|
| P2-05 | post-v3 | Cloud device farm | `@smoke` path on real devices at BrowserStack, daily; **postponed to 2027-03-10** (the sponsorship requires a 90-day-old project) | §5 P2-05 |
| P2-07 | post-v3 | `page.goto` timeout in the `perf` project | seen once on the inventory load of performance_glitch_user, cause not found; watch for a second case | §5 P2-07 |

---

## 3. Delivery log
> Lives in `LOGS.md` §2 (write-only; look up by Grep). A new delivery: ≤ 3 lines there, never here.

---

## 4. Uncommitted changes per session (multi-session coordination, `AGENTS.md` `[R-MULTI]`)
> When a file is done in a turn, record it here. Before preparing a commit, read this table. Delete a line in the same commit that carries its files (`[R-FRESH]`).

| Session | When (ISO) | Files | Summary |
|---|---|---|---|
| | | | |

---

<!-- end-hot -->

## 5. Backlog item details (cold — full body of each ID in table §2)
> Open with `Grep "#### <ID>"`. When an item changes: the body changes here; the table row only if title/summary changed.

### 🔴 P0 — Infrastructure and stability

### 🟡 P1 — Pending rules and features

### 🟢 P2 — Continuous improvement

#### P2-05 · Cloud device farm (post-v3)
- Origin: profile review 2026-12-21 — "cloud device farm" is a frequent mid-level QA job requirement and no public repo shows it yet; this repo already runs 3 engines + 2 emulated phones, so it is the natural home.
- Decided (operator, 2026-12-23): **BrowserStack**; separate workflow, daily + on demand, never blocking a PR; the 4 UI `@smoke` tests on a real iPhone (Safari), a real Android (Chrome) and one desktop browser. Credentials only in GitHub secrets (`[R-PRIVATE]`); the job is skipped when they are absent.
- Read on the provider's pages (2026-12-23): open-source plan = 5 users, 5 parallels, for the duration of the project; minutes and approval criteria not stated. Playwright 1.65 is the highest version listed (1.66 is not): only this job would install 1.65.2. Real iOS takes no multiple contexts, console logs or geolocation.
- `browserstack-node-sdk` 1.81.12 pulls the AWS, Google Cloud and Kubernetes clients: install it in the job only, pinned, never as a project dependency; try a plain connection first.
- To measure first, with the account: does the shared `storageState` work on real iOS (one context), do the fixtures (`failureDiagnostics`, `getByTestId`) work remotely, minutes used per run.
- **Postponed to 2027-03-10** (operator, 2026-12-23): BrowserStack sponsors only projects active for at least 90 days (repository created 2026-12-10) and answered the first application with that.
- To resume, in order: (1) the operator creates the secrets `BROWSERSTACK_USERNAME` and `BROWSERSTACK_ACCESS_KEY`; (2) measure and build the workflow; (3) after the first real run, add the required sentence "This project is tested with BrowserStack" to the README on `main` (not before: it would not be true); (4) the operator applies again at `browserstack.com/open-source`. If the account has no trial minutes for (2), ask the operator how to order (3) and (4).
- First platforms to try (provider's docs, not tested): iPhone 15 Pro Max iOS 17 `safari`, Google Pixel 9 Android 16.0 `chrome`, Windows 11 `chrome` latest; 3 sessions at once.
- Done when: green run linked in `LOGS.md`, README badge/section, and the grid's limits (parallel sessions, minutes) documented.

#### P2-07 · `page.goto` timeout in the `perf` project (post-v3)
- Seen once, 2026-12-22 (P2-04 validation): `page.goto` timed out on the inventory load of `glitch-user.spec`; then 15/15. Cause not found, and no trace was kept in the repository.
- Next case: read `last-failure.log` and `trace.zip` first (`[F-FAIL]`); the project runs with `retries: 0`, so CI shows it as red. Never raise the navigation timeout as the fix (`[R-FLAKY]`).
- Done when: cause known and handled, or no new case by 2027-03-31 (then it leaves the backlog with a line in `LOGS.md`).
