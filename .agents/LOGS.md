# LOGS.md — Validation and Delivery Changelog · playwright-e2e-portfolio

> **Write-only:** never read at session start; look things up with `Grep` by issue, PR, test title or date. Writing rules in `AGENTS.md` §0.1 `[R-DOC]` and §6.2.
> **Read triggers (`AGENTS.md` map):** (1) operator cites an issue/PR → Grep before acting; (2) `[F-CREATE]` step 1 → something removed on purpose is not recreated; (3) a test documented as validated is breaking → when and how it was validated; (4) question about what was done; (5) `update-context` before writing → complete the existing entry, never duplicate it.

## 1. Validations and increments
> One line per event, newest first: `- <YYYY-MM-DD> (<session>) · <file/ids> · Issue/PR · result`.
- 2026-12-11 (p1-06) · `api`, `api-mock`, `bdd-api-mock`, `cleanup` projects · P1-06 · 148 listed (135 + 11 mock + setup + teardown); real+mock API 14/14 on 1 worker with 1 `apiContext` per project (instrumentation reverted); `api-mode` annotation real/mock; hermetic 11/11 with `API_URL=http://127.0.0.1:9`, inverse proof ECONNREFUSED; teardown removed only its label (dummy `other-session` kept); `bdd-chromium` cart pilot and unit 23/23 green. Validated by the operator.
- 2026-12-11 (p1-05) · `matchers.spec › Domain matchers › *` [unit] (3, new), `checkout.spec › Checkout › Should calculate item total, 8% tax and grand total correctly [chromium]`, `cart.spec › Shopping cart › Should keep the cart after a page reload [chromium]`, `users.spec › REST API · /users › Should return 404 … (GET)` and `… › Should delete a user (DELETE) [api]` (real + mock), `user_api.feature › … › Should delete a user successfully (DELETE) [bdd-api]` · P1-05 · all green isolated; `cart-contents` measured as JSON id array in add order (`[4,2]`), absent before the first add; negative proof (throwaway `zz-amount`, deleted): `expect.soft` reported both wrong totals in one run, ASSERTION_MISMATCH, spec line kept. Validated by the operator; `.only` removed.
- 2026-12-11 (p1-04) · tags/steps/annotations on all v1 specs + 4 features · P1-04 · `--list --grep`: @smoke 17, @security 20, @contract 11, @known-defect 20 (+setup); green isolated: `inventory.spec › Inventory › Should log out and return to the login page [chromium]`, `checkout.spec › Checkout › Should complete a purchase from cart to order confirmation [chromium]`, `users.spec › REST API · /users › Should partially update a user and keep the other fields (PATCH) [api]`, BDD cart pilot, unit 20/20, API 7/7 mock mode; boxed failure (simple + nested) points to the spec line and stays ELEMENT_NOT_FOUND (throwaway `zz-box`, deleted). Validated by the operator.
- 2026-12-10 (p1-02) · `mockUsersBackend.spec › Mock users backend › *` [unit] (9) · P1-02 · validated by the operator; API + BDD-API 11/11 in mock mode with an unreachable `API_URL` and 11/11 in real mode; inverse proof: real mode on that URL fails with ECONNREFUSED.
- 2026-12-10 (bdd-f4) · `features/**` (21 scenarios) [bdd-chromium, bdd-chromium-guest, bdd-api] · P1-03 · 19 ported scenarios validated by the operator; whole BDD layer green with `CI=1` (forbidOnly, retries): 22/22 incl. setup, no flaky.
- 2026-12-10 (bdd-f1) · `cart.feature › … › Should add an item to the cart and display it in the cart page [bdd-chromium]`, `user_api.feature › … › Should fetch list of users successfully (GET) [bdd-api]` · P1-03 · BDD pilots green, validated by the operator; failure pipeline proved on BDD with a throwaway `zz-pipeline` scenario (deleted).
- 2026-12-10 (initial) · `checkout.spec › Checkout › *` [webkit] · no issue · first full regression: 1/92 red (first name cleared by the app); probe 3/80; after the re-fill loop in `CheckoutInfoPage.fill()`: 201/201 on WebKit. Classifier mislabel (ASSERTION as NOT_FOUND) fixed and pinned by `tests/unit/failureClassifier.spec.ts` (11 tests).
- 2026-12-10 (initial) · `inventory.spec › Inventory › Should log out and return to the login page [webkit]` · no issue · ~7% intermittent failure traced to the SauceDemo side-menu race (`AGENTS.md` §4.1); after `HeaderComponent.openMenu()` waits for the settled state: 151/151 WebKit, 61/61 Chromium+Firefox.
- 2026-12-10 (initial) · failure tooling (`failureTrace`, `failureArtifacts`, `inspector`, `refineWithTrace`) · no issue · validated with throwaway `zz-tool-check` specs (deleted): ELEMENT_NOT_FOUND, ELEMENT_NOT_ACTIONABLE, API_CONTRACT, API_STATUS classified correctly.
- 2026-12-10 (initial) · all specs · no issue · first full run: 35 tests, 91 executions green except the WebKit logout intermittency above.

## 2. Executive delivery log (newest first)
> A delivered backlog item becomes ≤ 3 lines here (date, PR, result, coverage) — `AGENTS.md` `[R-SYNC]`.
- 2026-12-11 · P1-06 fixtures and projects (v3 F1) · commit e6ad953, run 48724052682 · 7/7 jobs green, mock job now via `api-mock`/`bdd-api-mock`.
  Worker-scoped `apiContext`, `apiMode` option fixture + mock projects (146 local executions), `cleanup` teardown with the login namespaced by `SESSION_LABEL`. `persona` moved to P1-01.
- 2026-12-11 · P1-05 assertion toolkit (v3 F1) · commit 93792b1, run 48722687691 · 7/7 jobs green.
  `expect.extend` with `toMatchSchema` (keeps API_CONTRACT) and web-first `toShowAmount`; `expect.soft` on checkout totals; `expect.poll` on the persisted cart; 3 unit tests (79 tests).
- 2026-12-11 · P1-04 test organization (v3 F1) · commit 740bd79, run 48721456612 · 7/7 jobs green.
  Intent tags (@smoke/@security/@contract/@known-defect) on v1 specs and BDD, `test:smoke|security|contract` scripts, `@step` decorator boxing every Page Object/`UsersApi` action, `known-defect` annotations. No new tests.
- 2026-12-10 · P1-02 hermetic mock mode (v2.0, second block) · commit 1217aa2, run 48622453970 · 7/7 jobs green, incl. the new `api-mock` job (unreachable `API_URL`).
  `UsersApi` over an `HttpClient` (real `request` or `MockUsersBackend`, `USE_MOCKS`, default false); mock rules from measurements, pinned by 9 unit tests; data via `npm run mocks:record`. v2.0 closed: releases `v1.0.0` (5824748) and `v2.0.0`.
- 2026-12-10 · P1-03 BDD layer (v2.0, first block) · commit 63a2e16, run 48617597346 · 6/6 jobs green after a rerun (1st WebKit attempt hit a runner image without Ubuntu apt sources, `AGENTS.md` §1.8).
  21 `qa-cypress-portfolio` scenarios on `playwright-bdd` (`bdd-chromium`, `bdd-chromium-guest`, `bdd-api`), steps over the v1 fixtures via `mergeTests`; parity, not new coverage.
- 2026-12-10 · P0-01 first green CI · commit 4107689, run 48605376034 · 5/5 jobs green (quality gates, API, UI chromium/firefox/webkit); repository public at Kal9941/playwright-e2e-portfolio.

## 3. Historical notes
- 2026-12-10 · Project created as the Playwright counterpart of `qa-cypress-portfolio` (same SauceDemo + JSONPlaceholder scope).
