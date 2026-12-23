# ROADMAP.md — Status, Prioritized Backlog and Coordination · playwright-e2e-suite

> **Updated:** 2026-12-23 · **How to read:** hot down to `<!-- end-hot -->` — §1 numbers, §2 backlog table (title + 1 line), §3 pointer, §4 multi-session. Cold: §5 body of each item (`Grep "#### P1-01"`). Validation and delivery history: `LOGS.md`.

## 1. Status
- **168 tests** — login 12 · inventory 5 · cart 6 · checkout 6 · a11y 12 · visual 6 · personas 23 · context 4 · mobile 2 · network 5 · extra 13 · perf 5 · API 7 · unit 41 · BDD 21 (same source as `PROJECT_CONTEXT.md` §1); 336 executions across 3 browsers + 2 phones + extra target + perf + API + unit + BDD (21 `@visual` run on Linux only), +11 in mock mode (`api-mock`, `bdd-api-mock`) = 347.
- Active exceptions (`.only`/`@only`, `.skip`, `.fixme`, intentionally red): none (`@visual` skips off Linux by design).
- Version: **v3.0** delivered (Playwright feature depth, 12 items in 5 phases, `LOGS.md` §2); releases `v1.0.0`, `v2.0.0` and `v3.0.0` on GitHub.
- Next: no version planned; the post-v3 items are in §2.
- **Resume here:** P2-06 (screenshot noise), then P2-05 (device farm).

---

## 2. Active prioritized backlog
> One line per item: priority in the ID (`P0` infra/stability · `P1` pending rule/feature · `P2` continuous improvement), title, 1-line summary and where the body is (§5, cold). A delivered item leaves this table and becomes ≤ 3 lines in `LOGS.md` §2.

> **v3 phases** (order of work; a phase starts when the previous one is delivered): **F1** runner foundation · **F2** quality layers · **F3** network and API · **F4** extra target (`the-internet.herokuapp.com`) · **F5** performance and diagnostics.

| ID | v3 | Item | Summary | Detail |
|---|---|---|---|---|
| P0-02 | post-v3 | Allure button in the README | portfolio standard (operator, 2026-12-23): one clickable badge to the live report, alone under the summary line | §5 P0-02 |
| P2-06 | post-v3 | Chromium screenshot noise on CI | 1-16 px in medium-weight text differ in some runs; covered by a 20 px tolerance, cause unknown | §5 P2-06 |
| P2-05 | post-v3 | Cloud device farm | run the `@smoke` path on real browsers/devices in a cloud grid (BrowserStack / LambdaTest) as a separate CI job | §5 P2-05 |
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
#### P0-02 · Allure button in the README
- Request of the operator on 2026-12-23, from `cypress-bdd-suite` (PR #28), where the standard is live. The report itself is already published here: only the README changes.
- Do: put this line alone, right under the summary line (`> **N tests ...`) and before the first `---`; remove the `Allure-live report` badge from the top row:
  `[![Allure Report](https://img.shields.io/badge/Allure%20report-view%20live%20%E2%86%92-FF6A00?style=for-the-badge)](https://kal9941.github.io/playwright-e2e-suite/)`
- Same size as the other badges, left aligned: a bigger centered button was refused by the operator.
- Done when: the button opens the live report from the README on GitHub, and `[R-README]` in `AGENTS.md`, if present, describes it.

### 🟡 P1 — Pending rules and features

### 🟢 P2 — Continuous improvement

#### P2-06 · Chromium screenshot noise on CI (post-v3)
- Measured 2026-12-22: `visual.spec` flaky on Chromium in 3 of 5 runs with the container and 1 of 17 without it (small sample). Only the DM Sans medium-weight texts differ (title, buttons, completion header): 1 px cart, 5 checkout-info, 16 checkout-complete.
- Ruled out: the side menu layer (same pixels open or hidden); `--repeat-each` (no effect); the live Google Fonts stylesheet (it did name another DM Sans file once in 42 loads, but the noise appears with the stylesheet pinned too).
- Lead: in the image `v1.65.2-resolute`, a throwaway spec that opened the cart and ran one `page.evaluate` failed by 1 px in 2 of 2 zero-tolerance runs, while `visual.spec` passed 72/72; the difference between them was not found.
- Done when: cause known, `maxDiffPixels` back to 0 (today 20: a full stop, 2 px, goes unseen).

#### P2-05 · Cloud device farm (post-v3)
- Origin: profile review 2026-12-21 — "cloud device farm" is a frequent mid-level QA job requirement and no public repo shows it yet; this repo already runs 3 engines + 2 emulated phones, so it is the natural home.
- Scope: a separate, non-blocking CI job that runs the `@smoke` path on real browsers/devices in a cloud grid (BrowserStack Automate or LambdaTest; pick by open-source plan terms), with credentials only in GitHub secrets (`[R-PRIVATE]`) and the job skipped when they are absent (forks, local runs).
- Done when: green run linked in `LOGS.md`, README badge/section, and the grid's limits (parallel sessions, minutes) documented.

#### P2-07 · `page.goto` timeout in the `perf` project (post-v3)
- Seen once, 2026-12-22 (P2-04 validation): `page.goto` timed out on the inventory load of `glitch-user.spec`; then 15/15. Cause not found, and no trace was kept in the repository.
- Next case: read `last-failure.log` and `trace.zip` first (`[F-FAIL]`); the project runs with `retries: 0`, so CI shows it as red. Never raise the navigation timeout as the fix (`[R-FLAKY]`).
- Done when: cause known and handled, or no new case by 2027-03-31 (then it leaves the backlog with a line in `LOGS.md`).
