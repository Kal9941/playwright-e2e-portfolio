# PROJECT_CONTEXT.md — Architecture and Domain Master Context · playwright-e2e-portfolio

> **Updated:** 2026-12-10 · Working rules: `AGENTS.md` · Status and backlog: `ROADMAP.md` · History: `LOGS.md`.
> **How to read:** hot down to `<!-- end-hot -->` (§1–§5) plus §10.0 `[HOT]`; the rest is cold, opened on demand via the **Reading map** below. Numbering preserved.

## Reading map (on demand)
> **Hot** = §1–§5 + §10.0 (index, `[HOT]`). **Cold** = §6–§9 and §10.1+; open with `Grep` (route, title, file).

| Section (cold) | Answers | Read when |
|---|---|---|
| §6 Business rules | SauceDemo rules: login, cart, checkout, tax | the task touches that rule; before stating expected behavior |
| §7 Users and access | which demo user does what | a test needs a specific user behavior |
| §8 Contracts per route | status, fields, quirks measured on JSONPlaceholder | **always** before writing against a route: `Grep` the route |
| §9 Cross-browser behavior | differences measured between Chromium, Firefox and WebKit | a test fails on one browser only |
| §10.1+ Inventory | each test with location and what it validates | duplicate check before creating; impact of a change |

---

## 1. Overview and canonical count
Playwright + TypeScript counterpart of `qa-cypress-portfolio`: Web E2E on [SauceDemo](https://www.saucedemo.com) and REST API on [JSONPlaceholder](https://jsonplaceholder.typicode.com), with the engineering depth of `cypress-enterprise-suite` (failure classifier, failure trace, contracts, ACF governance).

| Spec | Tests | Scope | Notes |
|---|---|---|---|
| `tests/ui/login.spec.ts` | 12 | authentication, required fields, direct-access guard, 5 security payloads | opts out of the shared session |
| `tests/ui/inventory.spec.ts` | 5 | catalog, 3 sort orders, logout | |
| `tests/ui/cart.spec.ts` | 6 | add/remove, badge, button state, persistence | |
| `tests/ui/checkout.spec.ts` | 5 | purchase, totals oracle, 3 required fields | |
| `tests/ui/a11y.spec.ts` | 12 | axe vs measured baseline + ARIA structure of `main`, 6 flow pages | `@a11y`; axe tests `@known-defect` |
| `tests/ui/visual.spec.ts` | 6 | full-page screenshot per flow page, footer masked | `@visual`; Linux only (skipped elsewhere) |
| `tests/api/users.spec.ts` | 7 | GET list/one/404, POST, PUT, PATCH, DELETE with strict contracts | |
| `tests/unit/failureClassifier.spec.ts` | 11 | failure classifier fed with real error messages | framework self-test, no browser |
| `tests/unit/mockUsersBackend.spec.ts` | 9 | mock backend pinned to the measured API behavior | framework self-test, no network |
| `tests/unit/matchers.spec.ts` | 3 | `toMatchSchema` pass, failure message (API_CONTRACT) and `.not` | framework self-test, no browser |
| `tests/unit/summaryReporter.spec.ts` | 8 | CI step summary: totals, per project, failures by category, retries, missing blobs, append, escaping | framework self-test, no browser |
| `features/guest/login.feature` | 10 | BDD v2: login, required fields, 5 security payloads | `bdd-chromium-guest` (no session) |
| `features/ui/cart.feature` | 5 | BDD v2: add/remove, badge, button state | `bdd-chromium` only |
| `features/ui/checkout.feature` | 2 | BDD v2: purchase, empty-info error | `bdd-chromium` only |
| `features/api/user_api.feature` | 4 | BDD v2: GET list, POST, PUT, DELETE with strict contracts | `bdd-api` |
| **Total** | **105** | 46 UI × 3 browsers + 7 API + 31 unit + 21 BDD = **197 executions** (18 `@visual` skipped off Linux); + 11 in mock mode (`api-mock`, `bdd-api-mock`) = **208** (+1 setup, +1 teardown) | |

Current exceptions (`.only`, `.skip`, `.fixme`): see `ROADMAP.md` §1. History: `LOGS.md`.

---

## 2. Tech stack
- Playwright Test 1.65 · TypeScript 7 (strict, `noUncheckedIndexedAccess`) · Node ≥ 20 (CI on 24).
- Zod 4 (env and API contracts) · Faker 10 (synthetic data) · dotenv · playwright-bdd 9 (v2 Gherkin layer).
- Browsers: Chromium, Firefox, WebKit (projects); API project without a browser.
- CI: GitHub Actions (quality gates → PR `--only-changed` gate → API, API mock, BDD jobs + UI matrix 3 browsers × 2 shards → `merge` job). Each job writes a blob; `merge-reports` builds one HTML + JUnit + Markdown step summary.

---

## 3. Directory structure
```text
.agents/                 ACF governance (this folder) + skills/
.github/workflows/       playwright.yml
scripts/lint-agents.js   docs:lint for .agents/
scripts/record-api-mocks.mts  mocks:record (real GET /users → src/api/mocks/users.json)
src/config/env.ts        validated environment (Zod) + auth state path
src/pages/               Page Objects (BasePage, HeaderComponent, Login, Inventory, Cart, Checkout*)
src/api/                 UsersApi (Service Object) over an HttpClient (http.ts) + Zod schemas
src/api/mocks/           MockUsersBackend + users.json (recorded), used when apiMode is 'mock'
src/data/                users, product catalog oracle, Faker factories
src/fixtures/            ui.ts / api.ts — the only test entry points
src/support/             classifier, failure trace, artifacts, inspector, DOM probe, sanitize, session, money, contract
src/support/reporters/   summaryReporter (CI step summary, wired only in merge.config.ts)
src/support/a11y.ts      A11yScanner (axe → violated rule ids), fixture `a11y`
src/support/flowPages.ts the 6 purchase-flow pages and how to reach them (a11y + visual specs)
tests/ui/__snapshots__/  ARIA snapshots (`.aria.yml`, one per page, browser-agnostic)
tests/ui/visual.spec.ts-snapshots/  screenshot baselines (Linux, per browser; from CI update mode)
merge.config.ts          reporters for `merge-reports` (HTML + JUnit + summary)
tests/setup/             auth.setup.ts (login once → storageState) + auth.teardown.ts (cleanup project)
tests/ui/  tests/api/    specs
tests/unit/              framework self-tests (classifier)
features/{ui,api}/       v2 BDD .feature files; steps in features/steps/{ui,api}/
.features-gen/           generated by bddgen (git-ignored)
reports/  test-results/  generated (git-ignored)
```

---

## 4. Environment variables and configuration
- `BASE_URL` (default `https://www.saucedemo.com`), `API_URL` (default `https://jsonplaceholder.typicode.com`), `SAUCE_PASSWORD` (default `secret_sauce`) — validated at startup by `src/config/env.ts`.
- `USE_MOCKS` — default of the `apiMode` option: `false` (default) → `real` (JSONPlaceholder); `true` → `mock` (hermetic in-memory backend, `AGENTS.md` [R-MOCK]). The `api-mock`/`bdd-api-mock` projects set `mock` regardless. UI is always real.
- `SESSION_LABEL` — optional; namespaces `reports/failures/` and `reports/trace/` (default `session-pid-<pid>`).
- `CI` — enables `forbidOnly`, 2 retries, 2 workers and the `github` reporter.
- Timeouts: test 30 s · action 10 s · navigation 15 s · expect 5 s.

---

## 5. Architecture
- **Projects:** `setup` logs in once and saves `playwright/.auth/<SESSION_LABEL>/standard_user.json`; `chromium`/`firefox`/`webkit` (and `bdd-chromium`) depend on it and start authenticated; its teardown project `cleanup` deletes that folder at the end. `api`/`bdd-api` (real) and `api-mock`/`bdd-api-mock` (`apiMode: 'mock'`) run without a browser.
- **Fixtures as the only entry point:** Page Objects, `usersApi`, `inspector` and the auto fixture `failureDiagnostics` are injected; specs never build them.
- **API transport (Strategy):** `UsersApi` takes an `HttpClient`; the API fixture injects a worker-scoped `APIRequestContext` (`apiContext`) or `MockUsersBackend` by the `apiMode` option fixture and annotates the test with `api-mode`.
- **Failure pipeline:** classifier (9 categories) → trace refinement → artifacts per session (`AGENTS.md` §5).
- **Steps and tags (v3 P1-04):** Page Object / `UsersApi` actions are boxed `test.step`s via the `@step` decorator (`src/support/step.ts`); tests carry intent tags (`@smoke` 17, `@security` 20, `@contract` 11, `@known-defect` 38, `@a11y` 36, `@visual` 18 executions) and `known-defect` annotations.
- **Quality layers (v3 P2-01):** axe via `@axe-core/playwright` compared exactly with `src/data/a11yBaseline.ts`; `toMatchAriaSnapshot` on each page's `main`; `toHaveScreenshot` with Linux baselines regenerated by the CI `update_snapshots` dispatch mode. CI runs with `updateSnapshots: 'none'` (a missing baseline fails).
- **Domain matchers (v3 P1-05):** `src/support/matchers.ts` extends `expect` (re-exported by the fixtures): `toMatchSchema` (strict contract, keeps the API_CONTRACT message) and `toShowAmount` (web-first money check in cents).
- **Oracles:** expected values come from `src/data/products.ts` (catalog, prices, tax rate), never from the screen under test.

---

<!-- end-hot -->

# On-demand sections (cold) — open via the map; §10.0 is the only hot block below

## 6. Business rules and domain
### SauceDemo
- Login errors are prefixed with `Epic sadface:`; username is checked before password. (2026-12-10)
- Protected pages without a session redirect to `/` with `You can only access '<path>' when you are logged in.` (2026-12-10)
- Checkout requires first name, last name and postal code, validated in that order. (2026-12-10)
- Tax = 8% of the item total, rounded to cents; total = item total + tax. (2026-12-10)

## 7. Users and access
- `standard_user` (baseline), `locked_out_user` (rejected at login). Others available, not yet used: `problem_user`, `performance_glitch_user`, `error_user`, `visual_user` (`ROADMAP.md` P1-01).

## 8. Contracts per route `[ROUTE]`
| `[ROUTE]` | Contract | Origin |
|---|---|---|
| `GET /users` | 200, array of 10 users, unique ids, `UserSchema` strict | measured 2026-12-10 |
| `GET /users/:id` | 200 `UserSchema`; unknown **or non-numeric** id → 404 `{}` | measured 2026-12-10 |
| `POST /users` | 201, echoes payload + `id` (11 = list length + 1, **always**: an `id` in the payload is overwritten; `{}` → `{"id":11}`), not persisted | measured 2026-12-10 |
| `PUT /users/:id` | 200, payload + same `id`; unknown id → 404 `{}` | measured 2026-12-10 |
| `PATCH /users/:id` | 200, full user merged with the patch; **quirk:** unknown id → 200 with only the patch echoed | measured 2026-12-10 |
| `DELETE /users/:id` | 200 `{}`, **even for an unknown id** | measured 2026-12-10 |

## 9. Cross-browser behavior
- WebKit clicks reach the side-menu race window more often (~7% vs rare on Chromium/Firefox); see `AGENTS.md` §4.1. (2026-12-10)
- WebKit only: checkout step one clears the first filled field ~7 ms later in 1–4% of runs; see `AGENTS.md` §4.1. (2026-12-10)

## 10. Canonical test inventory
> **How to use:** Grep by title, file or route — index §10.0 says where; each §10.x line has the location (`L:` checked by Grep), the title and what it validates. Sync: `AGENTS.md` `[R-SYNC]`.

### 10.0 Index `[HOT]`
| File | Tests | Area | Routes / pages |
|---|---|---|---|
| `tests/ui/login.spec.ts` | 12 | authentication & security | `/`, `/inventory.html` |
| `tests/ui/inventory.spec.ts` | 5 | catalog, sorting, logout | `/inventory.html` |
| `tests/ui/cart.spec.ts` | 6 | cart | `/inventory.html`, `/cart.html` |
| `tests/ui/checkout.spec.ts` | 5 | checkout | `/checkout-step-one.html` → `/checkout-complete.html` |
| `tests/ui/a11y.spec.ts` | 12 | accessibility (axe + ARIA structure) | 6 flow pages, `/` → `/checkout-complete.html` |
| `tests/ui/visual.spec.ts` | 6 | visual regression (Linux only) | 6 flow pages |
| `tests/api/users.spec.ts` | 7 | REST `/users` | JSONPlaceholder |
| `tests/unit/failureClassifier.spec.ts` | 11 | framework self-test | — |
| `tests/unit/mockUsersBackend.spec.ts` | 9 | framework self-test (mock mode) | `/users` (in memory) |
| `tests/unit/matchers.spec.ts` | 3 | framework self-test (domain matchers) | — |
| `tests/unit/summaryReporter.spec.ts` | 8 | framework self-test (CI summary reporter) | — |
| `tests/setup/auth.setup.ts` | 1 (setup) | session bootstrap | `/` |
| `tests/setup/auth.teardown.ts` | 1 (teardown) | removes this session's stored login | — |
| `features/guest/login.feature` | 10 | BDD authentication & security | `/`, `/inventory.html` |
| `features/ui/cart.feature` | 5 | BDD cart | `/inventory.html`, `/cart.html` |
| `features/ui/checkout.feature` | 2 | BDD checkout | `/cart.html` → `/checkout-complete.html` |
| `features/api/user_api.feature` | 4 | BDD REST `/users` | JSONPlaceholder |

### 10.1 `tests/ui/login.spec.ts`
| # | L: | Title | Validates |
|---|---|---|---|
| 1 | 15 | Should log in with valid credentials and land on the inventory | URL + "Products" title |
| 2 | 22 | Should reject a locked out user | locked-out message, stays off inventory |
| 3 | 29 | Should reject invalid credentials | generic mismatch message |
| 4 | 35 | Should require the username when both fields are empty | field order |
| 5 | 41 | Should require the password when only the username is provided | |
| 6 | 47 | Should require the username when only the password is provided | |
| 7 | 53 | Should block direct access to the inventory without a session | guard message + login visible |
| 8–12 | 77 | Should reject {special characters · SQL injection · XSS script tag · oversized input (1,000 chars) · whitespace only} without executing or leaking it | mismatch message, no navigation, **no JS dialog** |

### 10.2 `tests/ui/inventory.spec.ts`
| # | L: | Title | Validates |
|---|---|---|---|
| 1 | 9 | Should list the full product catalog | count + names vs catalog oracle |
| 2 | 16 | Should sort products by price from low to high | ascending prices, full list |
| 3 | 24 | Should sort products by price from high to low | descending prices, full list |
| 4 | 32 | Should sort products by name from Z to A | names vs reversed oracle |
| 5 | 42 | Should log out and return to the login page | login visible + session really gone |

### 10.3 `tests/ui/cart.spec.ts`
| # | L: | Title | Validates |
|---|---|---|---|
| 1 | 9 | Should add an item and show it in the cart | badge 1 + item name |
| 2 | 17 | Should remove an item from the cart page and clear the badge | badge hidden + empty list |
| 3 | 26 | Should increment the badge for each item added | 1 → 2 |
| 4 | 34 | Should toggle the product button to "Remove" after adding it | button swap |
| 5 | 41 | Should remove an item from the inventory and restore "Add to cart" | badge hidden + button restored |
| 6 | 49 | Should keep the cart after a page reload | localStorage persistence |

### 10.4 `tests/ui/checkout.spec.ts`
| # | L: | Title | Validates |
|---|---|---|---|
| 1 | 16 | Should complete a purchase from cart to order confirmation | confirmation + cart emptied |
| 2 | 28 | Should calculate item total, 8% tax and grand total correctly | independent oracle in cents |
| 3–5 | 52 | Should require {firstName · lastName · postalCode} before continuing | message per field, stays on step one |

### 10.5 `tests/api/users.spec.ts`
| # | L: | Title | Validates |
|---|---|---|---|
| 1 | 12 | Should list users with a valid contract (GET) | 200, JSON, strict list contract, unique ids |
| 2 | 21 | Should fetch a single user by id (GET) | 200, contract, id |
| 3 | 29 | Should return 404 for a user that does not exist (GET) | 404 `{}` |
| 4 | 36 | Should create a user and echo the payload (POST) | 201, echo + id |
| 5 | 46 | Should replace a user (PUT) | 200, echo + same id |
| 6 | 56 | Should partially update a user and keep the other fields (PATCH) | 200, merged user |
| 7 | 67 | Should delete a user (DELETE) | 200 `{}` |

### 10.6 `tests/unit/failureClassifier.spec.ts`
| # | L: | Title | Validates |
|---|---|---|---|
| 1–9 | 67 | Should classify {assertionOnResolvedElement · elementNeverRendered · actionOnHiddenElement · contract · status · strictMode · testTimeout · network · browserClosed} as {category} | each real message → expected category |
| 10 | 72 | Should fall back to UNCLASSIFIED with a recommended action | fallback path |
| 11 | 79 | Should ignore ANSI color codes in the message | ANSI stripping |

### 10.7 BDD layer (v2) — `features/`
> Port of `qa-cypress-portfolio` (same scenario titles); parity, not new coverage: each one has a v1 twin (§10.1–§10.5). Steps diverge from Cypress only to assert more (`[R-AFP]`) or to take credentials from `env`/`USERS` (`[R-POM]`).

| # | Feature (L:) | Scenario | Validates | Steps |
|---|---|---|---|---|
| 1 | `guest/login.feature` (9) | Should login successfully with valid credentials | URL + "Products" title | `steps/ui/login.steps.ts` |
| 2–5 | `guest/login.feature` (13–25) | Should display an error message when {logging in with invalid credentials · submitting empty credentials · submitting only the username · submitting only the password} | error text | idem |
| 6–10 | `guest/login.feature` (29–45) | Should {handle special characters … · prevent SQL Injection … · prevent XSS … · handle excessively long input (1,000 chars) … · reject inputs containing only white spaces} | mismatch message, no navigation, **no JS dialog** | idem |
| 11 | `ui/cart.feature` (9) | Should add an item to the cart and display it in the cart page | badge 1 + exact cart list | `steps/ui/cart.steps.ts` |
| 12 | `ui/cart.feature` (15) | Should remove an item from inside the cart page and clear badge count | badge hidden + empty list | idem |
| 13 | `ui/cart.feature` (22) | Should increment cart badge count accurately when adding multiple items | badge 2 | idem |
| 14 | `ui/cart.feature` (27) | Should toggle button state to "Remove" after adding an item to the cart | Remove shown, Add hidden | idem |
| 15 | `ui/cart.feature` (31) | Should remove an item directly from the inventory page and restore the Add to Cart button | badge hidden, Add shown, Remove hidden | idem |
| 16 | `ui/checkout.feature` (11) | Should complete a purchase successfully from cart to order confirmation | confirmation + badge hidden | `steps/ui/checkout.steps.ts` |
| 17 | `ui/checkout.feature` (17) | Should display an error message when submitting empty personal info in checkout | first-name error, stays on step one | idem |
| 18 | `api/user_api.feature` (6) | Should fetch list of users successfully (GET) | 200 + strict list contract, non-empty | `steps/api/users.steps.ts` |
| 19 | `api/user_api.feature` (11) | Should create a new user successfully (POST) | 201 + contract + full echo | idem |
| 20 | `api/user_api.feature` (16) | Should update user information successfully (PUT) | 200 + contract + full echo with id | idem |
| 21 | `api/user_api.feature` (21) | Should delete a user successfully (DELETE) | 200 + body `{}` | idem |

### 10.8 `tests/unit/mockUsersBackend.spec.ts`
| # | L: | Title | Validates |
|---|---|---|---|
| 1 | 15 | Should keep the recorded fixture valid against the strict list contract | 200, content-type, strict list, unique ids |
| 2 | 24 | Should answer a known id and 404 {} for unknown or non-numeric ids (GET) | measured 404 rule |
| 3 | 36 | Should echo the payload with the next id and overwrite a payload id (POST) | id = length + 1, payload id ignored |
| 4 | 47 | Should replace a known user and answer 404 {} for an unknown id (PUT) | |
| 5 | 59 | Should merge the patch and echo only the patch for an unknown id (PATCH) | quirk reproduced |
| 6 | 71 | Should answer 200 {} for any id, known or not (DELETE) | quirk reproduced |
| 7 | 79 | Should not persist anything between requests | stateless like the real API |
| 8 | 88 | Should return a fresh copy on every read | no cross-test leak |
| 9 | 96 | Should fail loudly on a request it does not mock | no invented answers |

### 10.9 `tests/unit/matchers.spec.ts`
| # | L: | Title | Validates |
|---|---|---|---|
| 1 | 11 | Should pass toMatchSchema when the payload fits the strict contract | pass path |
| 2 | 15 | Should fail toMatchSchema with a message the classifier labels API_CONTRACT | `Contract violation [name]` + field + category |
| 3 | 28 | Should support .not on toMatchSchema | negation and its message |

### 10.10 `tests/unit/summaryReporter.spec.ts`
| # | L: | Title | Validates |
|---|---|---|---|
| 1 | 16 | Should total outcomes and list them per project | totals line + per-project rows |
| 2 | 28 | Should count a retried test once as flaky | `toSummaryRow` uses `outcome()`, category from the last attempt |
| 3 | 46 | Should group failures by classifier category | category table + failed test list |
| 4 | 61 | Should list a failure without annotation as UNCLASSIFIED | fallback category |
| 5 | 67 | Should omit the failures section when nothing failed | no empty section |
| 6 | 73 | Should flag the summary as incomplete when expected blobs are missing | "incomplete" title, never "passed", names the jobs |
| 7 | 81 | Should append to the step summary and read missing blobs from the environment | `GITHUB_STEP_SUMMARY` appended, `MISSING_BLOBS` read |
| 8 | 103 | Should escape pipes in test titles | Markdown list item stays valid |

### 10.11 `tests/ui/a11y.spec.ts`
> Data-driven over `FLOW_PAGES` (`src/support/flowPages.ts`): one describe `Accessibility · <page>` per page (login, inventory, cart, checkout-info, checkout-overview, checkout-complete).

| # | L: | Title | Validates |
|---|---|---|---|
| 1–6 | 19 | Should match the known axe violations on {page} | violated axe rule ids `toEqual` `A11Y_BASELINE[page]` (new or fixed rule fails) |
| 7–12 | 26 | Should keep the {page} structure | `main` vs `tests/ui/__snapshots__/a11y.spec.ts/<page>.aria.yml` |

### 10.12 `tests/ui/visual.spec.ts`
| # | L: | Title | Validates |
|---|---|---|---|
| 1–6 | 17 | Should look the same on {page} | full-page screenshot vs Linux baseline per browser, footer masked; skipped off Linux |
