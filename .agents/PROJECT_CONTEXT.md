# PROJECT_CONTEXT.md — Architecture and Domain Master Context · playwright-e2e-portfolio

> **Updated:** 2026-12-10 · Working rules: `AGENTS.md` · Status and backlog: `ROADMAP.md` · History: `HISTORICO.md`.
> **How to read:** hot down to `<!-- fim-quente -->` (§1–§5) plus §10.0 `[QUENTE]`; the rest is cold, opened on demand via the **Reading map** below. Numbering preserved.

## Reading map (on demand)
> **Hot** = §1–§5 + §10.0 (index, `[QUENTE]`). **Cold** = §6–§9 and §10.1+; open with `Grep` (route, title, file).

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
| `tests/api/users.spec.ts` | 7 | GET list/one/404, POST, PUT, PATCH, DELETE with strict contracts | |
| `tests/unit/failureClassifier.spec.ts` | 11 | failure classifier fed with real error messages | framework self-test, no browser |
| **Total** | **46** | 28 UI × 3 browsers + 7 API + 11 unit = **102 executions** (+1 setup) | |

Current exceptions (`.only`, `.skip`, `.fixme`): see `ROADMAP.md` §1. History: `HISTORICO.md`.

---

## 2. Tech stack
- Playwright Test 1.65 · TypeScript 7 (strict, `noUncheckedIndexedAccess`) · Node ≥ 20 (CI on 24).
- Zod 4 (env and API contracts) · Faker 10 (synthetic data) · dotenv.
- Browsers: Chromium, Firefox, WebKit (projects); API project without a browser.
- CI: GitHub Actions (quality gates → API job + UI matrix per browser). Reports: HTML + JUnit.

---

## 3. Directory structure
```text
.agents/                 ACF governance (this folder) + skills/
.github/workflows/       playwright.yml
scripts/lint-agents.js   docs:lint for .agents/
src/config/env.ts        validated environment (Zod) + auth state path
src/pages/               Page Objects (BasePage, HeaderComponent, Login, Inventory, Cart, Checkout*)
src/api/                 UsersApi (Service Object) + Zod schemas
src/data/                users, product catalog oracle, Faker factories
src/fixtures/            ui.ts / api.ts — the only test entry points
src/support/             classifier, failure trace, artifacts, inspector, DOM probe, sanitize, session, money, contract
tests/setup/             auth.setup.ts (login once → storageState)
tests/ui/  tests/api/    specs
tests/unit/              framework self-tests (classifier)
reports/  test-results/  generated (git-ignored)
```

---

## 4. Environment variables and configuration
- `BASE_URL` (default `https://www.saucedemo.com`), `API_URL` (default `https://jsonplaceholder.typicode.com`), `SAUCE_PASSWORD` (default `secret_sauce`) — validated at startup by `src/config/env.ts`.
- `SESSION_LABEL` — optional; namespaces `reports/failures/` and `reports/trace/` (default `session-pid-<pid>`).
- `CI` — enables `forbidOnly`, 2 retries, 2 workers and the `github` reporter.
- Timeouts: test 30 s · action 10 s · navigation 15 s · expect 5 s.

---

## 5. Architecture
- **Projects:** `setup` logs in once and saves `playwright/.auth/standard_user.json`; `chromium`/`firefox`/`webkit` depend on it and start authenticated; `api` runs without a browser.
- **Fixtures as the only entry point:** Page Objects, `usersApi`, `inspector` and the auto fixture `failureDiagnostics` are injected; specs never build them.
- **Failure pipeline:** classifier (9 categories) → trace refinement → artifacts per session (`AGENTS.md` §5).
- **Oracles:** expected values come from `src/data/products.ts` (catalog, prices, tax rate), never from the screen under test.

---

<!-- fim-quente -->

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
| `GET /users/:id` | 200 `UserSchema`; unknown id → 404 `{}` | measured 2026-12-10 |
| `POST /users` | 201, echoes payload + `id` (11), not persisted | measured 2026-12-10 |
| `PUT /users/:id` | 200, payload + same `id` | measured 2026-12-10 |
| `PATCH /users/:id` | 200, full user merged with the patch | measured 2026-12-10 |
| `DELETE /users/:id` | 200 `{}` | measured 2026-12-10 |

## 9. Cross-browser behavior
- WebKit clicks reach the side-menu race window more often (~7% vs rare on Chromium/Firefox); see `AGENTS.md` §4.1. (2026-12-10)
- WebKit only: checkout step one clears the first filled field ~7 ms later in 1–4% of runs; see `AGENTS.md` §4.1. (2026-12-10)

## 10. Canonical test inventory
> **How to use:** Grep by title, file or route — index §10.0 says where; each §10.x line has the location (`L:` checked by Grep), the title and what it validates. Sync: `AGENTS.md` `[R-SYNC]`.

### 10.0 Index `[QUENTE]`
| File | Tests | Area | Routes / pages |
|---|---|---|---|
| `tests/ui/login.spec.ts` | 12 | authentication & security | `/`, `/inventory.html` |
| `tests/ui/inventory.spec.ts` | 5 | catalog, sorting, logout | `/inventory.html` |
| `tests/ui/cart.spec.ts` | 6 | cart | `/inventory.html`, `/cart.html` |
| `tests/ui/checkout.spec.ts` | 5 | checkout | `/checkout-step-one.html` → `/checkout-complete.html` |
| `tests/api/users.spec.ts` | 7 | REST `/users` | JSONPlaceholder |
| `tests/unit/failureClassifier.spec.ts` | 11 | framework self-test | — |
| `tests/setup/auth.setup.ts` | 1 (setup) | session bootstrap | `/` |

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
