# PROJECT_CONTEXT.md — Architecture and Domain Master Context · playwright-e2e-suite

> **Updated:** 2026-12-23 · Working rules: `AGENTS.md` · Status and backlog: `ROADMAP.md` · History: `LOGS.md`.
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
Playwright + TypeScript counterpart of `cypress-bdd-suite`: Web E2E on [SauceDemo](https://www.saucedemo.com) and REST API on [JSONPlaceholder](https://jsonplaceholder.typicode.com), with the engineering depth of `cypress-enterprise-suite` (failure classifier, failure trace, contracts, ACF governance).

| Spec | Tests | Scope | Notes |
|---|---|---|---|
| `tests/ui/login.spec.ts` | 12 | authentication, required fields, direct-access guard, 5 security payloads | opts out of the shared session |
| `tests/ui/inventory.spec.ts` | 5 | catalog, 3 sort orders, logout | |
| `tests/ui/cart.spec.ts` | 6 | add/remove, badge, button state, persistence | |
| `tests/ui/checkout.spec.ts` | 6 | purchase, totals oracle, 3 required fields, receipt PDF download (UTC-named) | |
| `tests/ui/a11y.spec.ts` | 12 | axe vs measured baseline + ARIA structure of `main`, 6 flow pages | `@a11y`; axe tests `@known-defect` |
| `tests/ui/visual.spec.ts` | 6 | full-page screenshot per flow page, footer masked | `@visual`; Linux only (skipped elsewhere) |
| `tests/ui/personas/problem-user.spec.ts` | 9 | problem_user defects: images, sort, id parity cart, links, checkout | `persona: 'problem'`; `@known-defect` |
| `tests/ui/personas/error-user.spec.ts` | 6 | error_user defects: sort alert, cart throws, description, checkout | `persona: 'error'`; `@known-defect` |
| `tests/ui/personas/performance-glitch-user.spec.ts` | 2 | 5 s inventory delay: login vs standard, sort after the delay | `persona: 'performanceGlitch'`; `@known-defect` |
| `tests/ui/personas/visual-user.spec.ts` | 6 | visual_user drift: prices, layout, image, screenshot | `persona: 'visual'`; `@known-defect`; screenshot `@visual` Linux only |
| `tests/ui/context.spec.ts` | 4 | context emulation: footer year per `timezoneId` (+ `page.clock`) × 2, offline cart/SPA navigation, offline full load fails then recovers | desktop browsers |
| `tests/ui/dynamic-catalog.spec.ts` | 5 | Dynamic Catalog: random-delay spinner, slider rotation and dots (stopped `page.clock`), lazy-load batches and placeholder | characterization (no written requirement); desktop browsers |
| `tests/ui/network.spec.ts` | 5 | network control: deep-link 404 (`@known-defect`), no images, no app bundle, `page.route` vs `context.route` scope, HAR replay with zero live requests | desktop browsers; HAR `src/mocks/saucedemo-session.har` |
| `tests/ui/mobile.spec.ts` | 2 | phone layout: single column without horizontal scroll, full-width side menu by tap + logout | `@mobile`; `mobile-chrome` + `mobile-safari` only |
| `tests/extra/files.spec.ts` | 2 | upload through the file input, multi-file chooser of the drop zone | `extra` project (the-internet, Chromium) |
| `tests/extra/page-structure.spec.ts` | 7 | nested frames, editor iframe, alert / confirm / prompt, new tab, shadow DOM | `extra` |
| `tests/extra/interaction.spec.ts` | 4 | hover caption, HTTP Basic auth, emulated geolocation, entry ad closed by `addLocatorHandler` | `extra` |
| `tests/perf/journey.spec.ts` | 4 | budgets: inventory navigation/paint, purchase journey plain and on a throttled network, sort on a 4× slower CPU | `@perf`; project `perf` (Chromium, 1 worker) |
| `tests/perf/glitch-user.spec.ts` | 1 | performance_glitch_user busy loop = 5 s long task, inventory LCP over budget | `@perf` `@known-defect`; `persona: 'performanceGlitch'` |
| `tests/api/users.spec.ts` | 7 | GET list/one/404, POST, PUT, PATCH, DELETE with strict contracts | |
| `tests/unit/failureClassifier.spec.ts` | 11 | failure classifier fed with real error messages | framework self-test, no browser |
| `tests/unit/mockUsersBackend.spec.ts` | 9 | mock backend pinned to the measured API behavior | framework self-test, no network |
| `tests/unit/matchers.spec.ts` | 7 | `toMatchSchema` pass, failure message (API_CONTRACT), `.not`; `toBeWithinBudget` pass, ASSERTION_MISMATCH message, non-number, `.not` | framework self-test, no browser |
| `tests/unit/summaryReporter.spec.ts` | 8 | CI step summary: totals, per project, failures by category, retries, missing blobs, append, escaping | framework self-test, no browser |
| `tests/unit/discovery.spec.ts` | 6 | discovery tools: bundle/Page Object `data-test` extraction and cross-check, `UsersApi` route audit, V8 coverage ranges → ids that ran | |
| `features/guest/login.feature` | 10 | BDD v2: login, required fields, 5 security payloads | `bdd-chromium-guest` (no session) |
| `features/ui/cart.feature` | 5 | BDD v2: add/remove, badge, button state | `bdd-chromium` only |
| `features/ui/checkout.feature` | 2 | BDD v2: purchase, empty-info error | `bdd-chromium` only |
| `features/api/user_api.feature` | 4 | BDD v2: GET list, POST, PUT, DELETE with strict contracts | `bdd-api` |
| Subtotal UI | 84 | desktop browsers: `tests/ui/` except `mobile.spec.ts` | |
| Subtotal mobile | 2 | `mobile.spec.ts` | |
| Subtotal extra | 13 | `tests/extra/` | |
| Subtotal performance | 5 | `tests/perf/` | |
| Subtotal API | 7 | `tests/api/` | |
| Subtotal unit | 41 | `tests/unit/` | |
| Subtotal BDD | 21 | `features/` (17 UI, 4 API) | |
| **Total** | **173** | 84 UI × 3 browsers + 6 on 2 phones (4 `@smoke` + 2 `@mobile`) + 13 extra (Chromium) + 5 perf (Chromium) + 7 API + 41 unit + 21 BDD = **351 executions** (21 `@visual` skipped off Linux); + 11 in mock mode (`api-mock`, `bdd-api-mock`) = **362** (+1 setup, +1 teardown) | <!-- R-COUNT --> |

Outside the count: `performance/user_api_load.js` (k6 load on `GET /users`, CI job `load`, P2-02).

Current exceptions (`.only`, `.skip`, `.fixme`): see `ROADMAP.md` §1. History: `LOGS.md`.

---

## 2. Tech stack
- Playwright Test 1.66 · TypeScript 7 (strict, `noUncheckedIndexedAccess`) · Node ≥ 20 (CI on 24).
- Zod 4 (env and API contracts) · Faker 10 (synthetic data) · dotenv · playwright-bdd 10 (v2 Gherkin layer).
- k6 2.x (API load, `npm run perf:load`) · Chrome DevTools Protocol via `newCDPSession` (throttling, `perf` project).
- Browsers: Chromium, Firefox, WebKit (projects); API project without a browser.
- CI: GitHub Actions (quality gates → in parallel: PR `--only-changed` job, API, API mock, BDD jobs + UI matrix of 8 shards (Chromium 2, Firefox 3, WebKit 3) + mobile job (2 phones) → `merge` job). Browser jobs run in the official Playwright image. Each job writes a blob; `merge-reports` builds one HTML + JUnit + Markdown step summary, and the Allure report published on GitHub Pages from `main`.

---

## 3. Directory structure
```text
.agents/                 ACF governance (this folder) + skills/
.github/workflows/       playwright.yml
scripts/lint-agents.js   docs:lint for .agents/
scripts/record-api-mocks.mts  mocks:record (real GET /users → src/api/mocks/users.json)
scripts/record-sauce-har.mts  har:record (guest login → inventory → add to cart on Chromium, images aborted → src/mocks/saucedemo-session.har)
scripts/scan-elements.mts     scan:elements (live bundle data-test ids vs Page Object ids; exit 1 when a PO id is gone)
scripts/audit-routes.mts      audit:routes (UsersApi methods without a caller in tests/api or features/steps; quality gate)
scripts/schema-drift.mts      schema:drift (live /users endpoints vs the strict Zod schemas, every mismatch listed)
scripts/coverage-report.mts   coverage:report (merges JS_COVERAGE=1 runs: % bundle executed, data-test ids that ran / never ran)
src/support/discovery/       pure logic of the four tools (unit-tested; no relative imports, loaded by Node scripts)
.github/workflows/discovery.yml  daily 06:00 UTC + manual: scan:elements, schema:drift, JS coverage
performance/user_api_load.js  k6 load on GET /users (perf:load); scripts/run-k6.sh = CI wrapper (threshold → warning)
tests/perf/                   performance budgets (project perf, Chromium, 1 worker)
src/support/performance.ts    PerfProbe: Performance API timings, long tasks, CDP throttling (fixture perf)
src/data/perfBudgets.ts       measured budgets + throttle profiles (change only from a new measurement)
src/support/sauceAssets.ts    URL patterns of what SauceDemo fetches (site, app bundle, images, browser PWA metadata) + HAR path
src/config/env.ts        validated environment (Zod) + auth state path
src/pages/               Page Objects (BasePage, HeaderComponent, Login, Inventory, Cart, Checkout*)
src/pages/extra/         Page Objects of the extra target the-internet (ExtraPage base, roles/text first, ids where none)
src/api/                 UsersApi (Service Object) over an HttpClient (http.ts) + Zod schemas
src/api/mocks/           MockUsersBackend + users.json (recorded), used when apiMode is 'mock'
src/data/                users, product catalog oracle, Faker factories
src/fixtures/            ui.ts / api.ts / extra.ts — the only test entry points
src/support/             classifier, failure trace, artifacts, inspector, DOM probe, sanitize, session, money, contract
src/support/reporters/   summaryReporter (CI step summary, wired only in merge.config.ts)
src/support/a11y.ts      A11yScanner (axe → violated rule ids), fixture `a11y`
src/support/webFonts.ts  `pinWebFonts`: recorded Google Fonts files (`src/mocks/fonts/`, OFL) for the screenshot tests
src/support/flowPages.ts the 6 purchase-flow pages and how to reach them (a11y + visual specs)
src/pages/ProductPage.ts product detail page (`/inventory-item.html?id=`)
src/pages/DynamicCatalogPages.ts  the three Dynamic Catalog pages (spinner, slider, lazy load) and their shared card
tests/ui/personas/       one spec per special SauceDemo user (`persona` option, top-level per file)
tests/ui/__snapshots__/  ARIA snapshots (`.aria.yml`, one per page, browser-agnostic)
tests/ui/visual.spec.ts-snapshots/  screenshot baselines (Linux, per browser; from CI update mode)
merge.config.ts          reporters for `merge-reports` (HTML + JUnit + summary + Allure results)
scripts/allure-report.sh, publish-allure.sh  Allure 2 report with trend history → `gh-pages` (CI only)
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
- **Steps and tags (v3 P1-04):** Page Object / `UsersApi` actions are boxed `test.step`s via the `@step` decorator (`src/support/step.ts`); tests carry intent tags (`@smoke` 25, `@security` 20, `@contract` 11, `@known-defect` 111, `@a11y` 36, `@visual` 21, `@mobile` 4, `@perf` 5 executions) and `known-defect` annotations.
- **Personas (v3 P1-01):** worker option `persona` (`standard` default = the `setup` session); any other persona logs in once per worker (`personaState`, file `playwright/.auth/<label>/<user>-w<n>.json`, removed by `cleanup`) and overrides `storageState`. A worker option must be set at the top of a spec file.
- **Extra target (v3 P1-10):** `the-internet.herokuapp.com` (`EXTRA_URL`) holds the browser capabilities SauceDemo lacks; project `extra` (Chromium, 60 s test / 30 s navigation budgets), fixture `src/fixtures/extra.ts`, own CI job. No login, no `setup` dependency.
- **Discovery (v3 P2-03):** `audit:routes` gates every push/PR; `scan:elements`, `schema:drift` and JS coverage run in the scheduled `discovery.yml`. JS coverage is the `jsCoverage` auto fixture (`JS_COVERAGE=1`, Chromium only) writing `reports/coverage/raw/` + the bundle source; the site has no source map, so the report anchors on `data-test` literals.
- **Network (v3 P1-09):** route patterns live in `src/support/sauceAssets.ts` (hash-agnostic). The HAR is recorded by `npm run har:record` (Chromium, no images, ~590 KB: almost all the JS bundle) and replayed with `notFound: 'fallback'` over a tripwire route that collects any request that would reach the live site.
- **Emulation (v3 P1-08):** projects `mobile-chrome` (Pixel 7) and `mobile-safari` (iPhone 15) run `grep: /@smoke|@mobile/`; desktop projects `grepInvert: /@mobile/`. Context options are set per `describe` with `test.use` (`timezoneId`) or on the fixture `context` (`setOffline`); time is frozen with `page.clock`.
- **Quality layers (v3 P2-01):** axe via `@axe-core/playwright` compared exactly with `src/data/a11yBaseline.ts`; `toMatchAriaSnapshot` on each page's `main`; `toHaveScreenshot` (zero tolerance, recorded web fonts) with Linux baselines regenerated by the CI `update_snapshots` dispatch mode. CI runs with `updateSnapshots: 'none'` (a missing baseline fails).
- **Domain matchers (v3 P1-05):** `src/support/matchers.ts` extends `expect` (re-exported by the fixtures): `toMatchSchema` (strict contract, keeps the API_CONTRACT message) and `toShowAmount` (web-first money check in cents).
- **Performance (v3 P2-02):** project `perf` (`tests/perf/`, Chromium, `workers: 1`, `retries: 0`, `setup` session) + own blocking CI job; `PerfProbe` reads `PerformanceNavigationTiming`, paint, LCP and `longtask` (observers registered by `addInitScript` before `goto`) and throttles through CDP; `toBeWithinBudget` asserts `PERF_BUDGETS` (worst measured × 2, network ≥ +500 ms). Every test attaches `perf-metrics`. k6 runs in job `load`, outside Playwright.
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
- `standard_user` (baseline), `locked_out_user` (rejected at login).
- Special users (source `saucelabs/sample-app-web` @57bb99c + live site, 2026-12-11; problem/error act by product **id parity**: odd → add fails, even → remove fails):
  - `problem_user`: every image `sl-404`; sort ignored (no alert); product link opens id+1; About → `saucelabs.com/error/404`; last name typed into first name ("Last Name is required"); overview doubles the item total (reachable only by URL); Finish keeps the cart.
  - `error_user`: sort → alert "Sorting is broken! This error has been reported to Backtrace."; add/remove throw `Failed to add item to the cart.` / `Failed to remove item from cart.`; detail page has **no description** (live site; the repo renders a fallback text); last name throws a TypeError but Continue passes; Finish throws `cesetRart is not a function`.
  - `performance_glitch_user`: 5 s busy loop on every inventory render (login, sort).
  - `visual_user`: random displayed prices (checkout charges the catalog); first image `sl-404`; cart icon below the header row; menu icon rotated 3°; 6th Add button out of its column; cart Checkout button at the top of the page.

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
- WebKit and Firefox: a field focused before the header menu finishes mounting loses the text being filled; Chromium keeps it; see `AGENTS.md` §4.1. (2026-12-22, P2-04)

## 10. Canonical test inventory
> **How to use:** Grep by title, file or route — index §10.0 says where; each §10.x line has the location (`L:` checked by Grep), the title and what it validates. Sync: `AGENTS.md` `[R-SYNC]`.

### 10.0 Index `[HOT]`
| File | Tests | Area | Routes / pages |
|---|---|---|---|
| `tests/ui/login.spec.ts` | 12 | authentication & security | `/`, `/inventory.html` |
| `tests/ui/inventory.spec.ts` | 5 | catalog, sorting, logout | `/inventory.html` |
| `tests/ui/cart.spec.ts` | 6 | cart | `/inventory.html`, `/cart.html` |
| `tests/ui/checkout.spec.ts` | 6 | checkout + receipt download | `/checkout-step-one.html` → `/checkout-complete.html` |
| `tests/ui/a11y.spec.ts` | 12 | accessibility (axe + ARIA structure) | 6 flow pages, `/` → `/checkout-complete.html` |
| `tests/ui/visual.spec.ts` | 6 | visual regression (Linux only) | 6 flow pages |
| `tests/ui/personas/*.spec.ts` | 23 | special users as known defects (P1-01) | inventory, product, cart, checkout |
| `tests/ui/context.spec.ts` + `mobile.spec.ts` | 6 | device and context emulation (P1-08) | inventory, cart, menu, footer |
| `tests/ui/dynamic-catalog.spec.ts` | 5 | Dynamic Catalog | `/dynamic-catalog-{spinner,slider,lazy-load}.html` |
| `tests/ui/network.spec.ts` | 5 | network control (P1-09) | inventory, cart, login |
| `tests/extra/*.spec.ts` | 13 | browser capabilities on the extra target (P1-10) | the-internet: `/upload`, frames, alerts, windows, shadow DOM, hovers, auth, geolocation, entry ad |
| `tests/perf/*.spec.ts` | 5 | performance budgets (P2-02) | `/inventory.html` → `/checkout-complete.html` |
| `tests/api/users.spec.ts` | 7 | REST `/users` | JSONPlaceholder |
| `tests/unit/failureClassifier.spec.ts` | 11 | framework self-test | — |
| `tests/unit/mockUsersBackend.spec.ts` | 9 | framework self-test (mock mode) | `/users` (in memory) |
| `tests/unit/matchers.spec.ts` | 7 | framework self-test (domain matchers) | — |
| `tests/unit/summaryReporter.spec.ts` | 8 | framework self-test (CI summary reporter) | — |
| `tests/unit/discovery.spec.ts` | 6 | framework self-test (discovery tools, P2-03) | — |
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
| 6 | 39 | receipt › Should download the order receipt as a PDF named after the UTC time of the click | `Pacific/Kiritimati` + fixed clock → `swag-labs-order-2026-12-31_12-00-00.pdf`, `%PDF-` header, > 1 KB |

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
> Port of `cypress-bdd-suite` (same scenario titles); parity, not new coverage: each one has a v1 twin (§10.1–§10.5). Steps diverge from Cypress only to assert more (`[R-AFP]`) or to take credentials from `env`/`USERS` (`[R-POM]`).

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
| 4 | 35 | Should pass toBeWithinBudget at or under the budget | `<` and `=` budget |
| 5 | 40 | Should fail toBeWithinBudget with a message the classifier labels ASSERTION_MISMATCH | label, `Expected: <= …`, `Received: …`, category |
| 6 | 54 | Should fail toBeWithinBudget when the value is not a measurement | NaN fails with and without `.not` (missing metric) |
| 7 | 58 | Should support .not on toBeWithinBudget | negation and its message |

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

### 10.13 `tests/ui/personas/` (P1-01)
| Spec | L: | Title | Validates |
|---|---|---|---|
| `problem-user` | 22 | Should show the placeholder image for every product | 6 × `sl-404.jpg` |
| `problem-user` | 26 | Should keep the A to Z order whatever sort is chosen | za/lohi/hilo → A to Z, no dialog |
| `problem-user` | 34 | Should not add the products with an odd id to the cart | badge hidden, Add buttons stay |
| `problem-user` | 41 | Should not remove the products with an even id from the inventory | badge stays, Remove buttons stay |
| `problem-user` | 50 | Should open the next product when a product link is clicked | Backpack (4) → Fleece (5) |
| `problem-user` | 60 | Should point the About link to the Sauce Labs 404 page | `href` |
| `problem-user` | 66 | Should write the last name into the first name field and block the checkout | field values + error |
| `problem-user` | 84 | Should double the item total on the order overview | 2× catalog, tax, total |
| `problem-user` | 98 | Should keep the cart after the order is finished | badge + `cart-contents` |
| `error-user` | 21 | Should alert that sorting is broken and keep the order | dialog text, A to Z |
| `error-user` | 28 | Should throw when a product with an odd id is added to the cart | distinct pageerror, badge hidden |
| `error-user` | 36 | Should throw when a product with an even id is removed from the inventory | distinct pageerror, badge stays |
| `error-user` | 49 | Should open the product page without its description | name + price, no description |
| `error-user` | 57 | Should continue the checkout without a last name after the field throws | TypeError, overview reached |
| `error-user` | 79 | Should fail to finish the order | `cesetRart` error, stays on overview |
| `performance-glitch-user` | 22 | Should log in seconds slower than the standard user | ≥ 4 s over a standard login, same test |
| `performance-glitch-user` | 39 | Should sort by price once the delay is over | `expect.poll` vs catalog order |
| `visual-user` | 23 | Should charge catalog prices whatever prices are displayed | displayed ≠ catalog; overview = catalog |
| `visual-user` | 43 | Should move the cart icon out of the header row and tilt the menu icon | row centers differ; `transform` matrix |
| `visual-user` | 54 | Should push the last Add to cart button out of its column | 6th vs 4th x |
| `visual-user` | 62 | Should move the Checkout button out of the cart footer | Checkout vs Continue shopping y |
| `visual-user` | 73 | Should show the placeholder image only for the first product | first `sl-404`, others real |
| `visual-user` | 81 | Should keep the drifted inventory layout | screenshot, prices hidden by `stylePath` (random width), Linux only |

### 10.14 Emulation (P1-08)
| Spec | L: | Title | Validates |
|---|---|---|---|
| `context` | 17 | Time zone Pacific/Kiritimati › Should print the copyright year of the browser time zone | `© 2027` at 2026-12-31 12:00 UTC (oracle `Intl` in Node) |
| `context` | 17 | Time zone Pacific/Pago_Pago › Should print the copyright year of the browser time zone | `© 2026` at the same instant |
| `context` | 32 | Offline › Should keep the cart and in-app navigation working offline | `navigator.onLine` false, add + open cart |
| `context` | 44 | Offline › Should fail a full page load offline and recover online | `goto` rejects; online again → cart kept |
| `mobile` | 10 | Mobile layout › Should stack the catalog in a single column without horizontal scroll | one x, width > 80 % viewport, no h-scroll |
| `mobile` | 20 | Mobile layout › Should open the side menu across the screen by tap and log out | menu width = viewport, login page |

### 10.15 Network control (P1-09)
| Spec | L: | Title | Validates |
|---|---|---|---|
| `network` | 15 | Network control › Should answer a deep link with 404 and still render the page | `waitForResponse` status 404 for inventory and cart, title visible (`@known-defect`) |
| `network` | 36 | Network control › Should keep the catalog and the cart working without product images | images aborted: 6 broken, add to cart → badge 1 |
| `network` | 46 | Network control › Should render nothing without the application bundle | bundle `requestfailed`, 0 items, no header |
| `network` | 57 | Network control › Should limit page.route to its page and extend context.route to new pages | page A broken / sibling loaded; new page after `context.route` broken |
| `network` | 82 | HAR replay › Should replay login, catalog and cart from a recorded HAR without reaching the site | login + 6 items + badge from the HAR, tripwire list empty |

### 10.16 `tests/unit/discovery.spec.ts` (P2-03)
| # | L: | Title | Validates |
|---|---|---|---|
| 1 | 17 | Discovery: elements › Should read exact ids and template prefixes from the bundle | `"data-test"`/`testId` literals, templates cut at `${` |
| 2 | 27 | Discovery: elements › Should read static and template ids from Page Object sources | `byTestId`/`getByTestId`, static and template |
| 3 | 39 | Discovery: elements › Should flag a Page Object id the bundle lost and list bundle ids no Page Object uses | missing / unused; composed `add-to-cart` found by literal |
| 4 | 55 | Discovery: API routes › Should count the spec files that call each UsersApi method and flag the untested ones | callers per `@step` method, empty list = untested |
| 5 | 81 | Discovery: JS coverage › Should keep only executed bytes, honoring nested unexecuted blocks | innermost V8 range wins |
| 6 | 88 | Discovery: JS coverage › Should split data-test ids by whether their code ran | id literal offset inside / outside executed ranges |

### 10.17 Extra target — `tests/extra/` (P1-10, project `extra`)
| # | L: | Spec › Title | Validates |
|---|---|---|---|
| 1 | 6 | files › Files › Should upload a file through the file input | `setInputFiles` + submit → "File Uploaded!" + file name |
| 2 | 18 | files › Files › Should open a multi-file chooser from the drop zone | `filechooser` event, `isMultiple()` |
| 3 | 5 | page-structure › Should read every frame of a nested frameset | nested `frameLocator`: LEFT, MIDDLE, RIGHT, BOTTOM |
| 4 | 14 | page-structure › Should read the editor content inside its iframe | TinyMCE iframe paragraph |
| 5 | 20 | page-structure › Should accept a JS alert | dialog type/message + result |
| 6 | 30 | page-structure › Should dismiss a JS confirm | "You clicked: Cancel" |
| 7 | 39 | page-structure › Should answer a JS prompt | empty default, "You entered: playwright" |
| 8 | 49 | page-structure › Should follow a link into a new tab | `context.waitForEvent('page')`, URL + heading, 2 pages |
| 9 | 59 | page-structure › Should style the shadow DOM paragraph and render the slotted text | shadow `<p>` background `#666` + slotted text |
| 10 | 5 | interaction › Should reveal an avatar caption on hover | hidden → visible after `hover()` |
| 11 | 18 | interaction › with HTTP credentials › Should pass HTTP Basic auth | `httpCredentials` (public demo admin/admin) |
| 12 | 28 | interaction › with an emulated position › Should report the emulated geolocation | `geolocation` + permission → printed coordinates |
| 13 | 37 | interaction › Should close an entry ad through a locator handler before acting | `addLocatorHandler` ran once, modal hidden |

### 10.18 Performance — `tests/perf/` (P2-02, project `perf`)
| # | L: | Spec › Title | Validates |
|---|---|---|---|
| 1 | 29 | journey › Performance budgets › Should load the inventory within the navigation and paint budget | TTFB, DCL, load, FCP, LCP ≤ `PERF_BUDGETS.inventoryLoad` (soft, each named) |
| 2 | 42 | journey › Performance budgets › Should keep the smoke journey within the throttled budget on a slow network | CDP 150 ms / 1.6 Mbps purchase ≤ `throttledSmokeMs` |
| 3 | 51 | journey › Performance budgets › Should complete the checkout journey within budget | unthrottled purchase ≤ `checkoutJourneyMs` and < `throttledJourneyFloorMs` (runs after #2: a throttling leak fails it, proved with a simulated leak) |
| 4 | 58 | journey › Performance budgets › Should keep sorting the catalog within budget with a 4× slower CPU | CDP CPU ×4 sort hilo ≤ `cpuSortMs` + price order vs catalog oracle |
| 5 | 16 | glitch-user › performance_glitch_user budgets › Should record the inventory busy loop as a long task over the budget | longest task ≥ 4 s; LCP **not** within the inventory budget ([R-AFP] proof) |

### 10.19 Dynamic Catalog — `tests/ui/dynamic-catalog.spec.ts`
| # | L: | Title | Validates |
|---|---|---|---|
| 1 | 26 | with the clock stopped › Should replace the spinner with the products after the random delay | spinner still alone at 499 ms; by 3 s it is gone, 6 products with name + price |
| 2 | 43 | with the clock stopped › Should show the next product every 2 seconds and start over after the last | same product at 1,999 ms, next one at 2,000 ms, full turn of 6 |
| 3 | 59 | with the clock stopped › Should show the product of the clicked dot and mark it as current | name, price, `aria-current` moves |
| 4 | 74 | Should add a batch of cards each time the end of the list is reached | 12 → 18 → 24 → 30 cards |
| 5 | 85 | Should load a card only when it is scrolled into view | `Loading…` and no name → catalog product + price |
