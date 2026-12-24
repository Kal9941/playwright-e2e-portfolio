# 🎭 Playwright E2E & API Portfolio — Cross-Browser Web, REST API & BDD

[![CI](https://img.shields.io/github/actions/workflow/status/Kal9941/playwright-e2e-suite/playwright.yml?branch=main&label=CI&logo=github&style=for-the-badge)](https://github.com/Kal9941/playwright-e2e-suite/actions/workflows/playwright.yml)
![Playwright](https://img.shields.io/badge/Playwright-1.66-2EAD33?style=for-the-badge&logo=playwright&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Zod](https://img.shields.io/badge/Contracts-Zod-3E67B1?style=for-the-badge&logo=zod&logoColor=white)
[![AI Governance](https://img.shields.io/badge/AI%20Governance-ACF-blueviolet?style=for-the-badge)](#-ai-agent-governance-agents)

> **173 tests · 351 executions** on Chromium, Firefox, WebKit and 2 emulated phones · [SauceDemo](https://www.saucedemo.com) (web) and [JSONPlaceholder](https://jsonplaceholder.typicode.com) (REST API) + [the-internet](https://the-internet.herokuapp.com) (browser capabilities) · the Playwright + TypeScript counterpart of [cypress-bdd-suite](https://github.com/Kal9941/cypress-bdd-suite) and [selenium-java-cucumber-suite](https://github.com/Kal9941/selenium-java-cucumber-suite), with the same scenario titles. <!-- R-COUNT -->

[![Allure Report](https://img.shields.io/badge/Allure%20report-view%20live%20%E2%86%92-FF6A00?style=for-the-badge)](https://kal9941.github.io/playwright-e2e-suite/)

---

## ⚡ Executive Summary

| Capability | Implementation | Result |
| :--- | :--- | :--- |
| **Cross-browser coverage** | 84 UI tests × Chromium, Firefox, WebKit + 6 on 2 emulated phones + 13 extra-target + 5 performance + 7 API + 41 unit + 21 BDD | **351 executions** per run <!-- R-COUNT: UI --> <!-- R-COUNT: extra --> <!-- R-COUNT: performance --> <!-- R-COUNT: API --> <!-- R-COUNT: unit --> <!-- R-COUNT: BDD --> |
| **Fast authenticated runs** | `setup` project logs in once → `storageState` reused by every UI project | One login per run; `login.spec.ts` still covers login with 12 tests |
| **Contract stability** | **Zod `.strict()`** schemas on every `/users` response | An extra, missing or retyped field fails with the full list of mismatches |
| **Mean Time to Diagnose** | 9-category **failure classifier** + **failure trace** probing every locator in the error | A red test arrives with category, cause and next action |
| **Independent oracles** | Expected prices, tax and totals computed from the catalog, in cents | Checkout math is verified, not copied from the screen |
| **Flakiness at the cause** | Two app races, seen mostly on WebKit, measured and handled in the Page Objects | Side menu ~7% → 151/151; checkout field losing its text ~1.5% → 90/90, with no retries or sleeps |
| **Self-tested tooling** | 41 unit tests (11 on the classifier, fed with real Playwright errors) | Diagnostics, mock backend, CI summary and discovery tools checked without a browser <!-- R-COUNT: unit --> |
| **Performance budgets** | Performance API (TTFB, DCL, load, FCP, LCP, long tasks) + CDP network/CPU throttling on Chromium; k6 load on `GET /users` | Budgets = 2× the worst of 20 local + 3 CI runs (inventory LCP worst 716 ms → budget 1 450 ms); the 5 s `performance_glitch_user` defect fails the same budget (LCP ≥ 5.1 s); k6 p95 43–74 ms |
| **AI agent governance** | [Agents Context Framework](https://github.com/Kal9941/agents-context-framework) hot/cold memory in `.agents/` | Rules, status and history linted on every pull request |

### 🧰 Playwright Features in Use

Each feature below works inside a real test, and CI runs it on every pull request. The last column names one test to open first.

| Area | Playwright features | What the tests prove | See it in |
| :--- | :--- | :--- | :--- |
| 🌐 **Network** | `page.route` and `context.route` (abort, fulfill), `routeFromHAR`, `waitForResponse` | The store works without images and shows nothing without its bundle; a recorded session runs without one request to the live site | [`network.spec`](tests/ui/network.spec.ts) · *Should replay login, catalog and cart from a recorded HAR without reaching the site* |
| 🔌 **API** | `APIRequestContext` in a worker fixture, option fixture for the transport | The same tests and strict contracts pass on the real API and on an in-memory backend | [`users.spec`](tests/api/users.spec.ts) |
| 🔑 **Session & users** | `setup` and teardown projects, `storageState`, worker-scoped option fixture | One login serves the logged-in UI tests of the whole run; `test.use({ persona })` switches to another store user | [`problem-user.spec`](tests/ui/personas/problem-user.spec.ts) · *Should not add the products with an odd id to the cart* |
| ⏱️ **Time** | `page.clock` (`install`, `pauseAt`, `runFor`, `setFixedTime`), `timezoneId` | The slider changes at 2,000 ms and not at 1,999; the footer year follows the time zone | [`dynamic-catalog.spec`](tests/ui/dynamic-catalog.spec.ts) · *Should show the next product every 2 seconds and start over after the last* |
| 📱 **Devices & offline** | `devices` (Pixel 7, iPhone 15), `tap`, `setOffline` | Phones get one column and a full-width menu; the cart still works offline | [`mobile.spec`](tests/ui/mobile.spec.ts) · *Should open the side menu across the screen by tap and log out* |
| 🖥️ **Browser** | `frameLocator`, dialogs, new tabs, shadow DOM, uploads, downloads, `httpCredentials`, `geolocation`, `addLocatorHandler` | The test follows the user out of the page: into frames, files, a second tab and an ad that must be closed first | [`tests/extra`](tests/extra) · *Should close an entry ad through a locator handler before acting* |
| ♿ **Accessibility** | `toMatchAriaSnapshot`, `@axe-core/playwright` | The violations are exactly the known ones, and the page structure read by screen readers did not change | [`a11y.spec`](tests/ui/a11y.spec.ts) |
| 👁️ **Visual** | `toHaveScreenshot` with `mask` and `stylePath` | No pixel differs over the color threshold on the 6 purchase pages, in 3 browsers | [`visual.spec`](tests/ui/visual.spec.ts) |
| ⚡ **Performance** | `newCDPSession` (slow network and CPU), `addInitScript` | Page load, purchase and sorting stay within measured budgets, also on a slow network and a 4× slower CPU | [`journey.spec`](tests/perf/journey.spec.ts) · *Should keep the smoke journey within the throttled budget on a slow network* |
| 🧩 **Extending Playwright** | `test.extend`, `mergeTests`, `expect.extend`, boxed `test.step`, custom reporter | Tests read as store actions, and a failure points to the line of the test, not to the Page Object | [`step.ts`](src/support/step.ts) · [`matchers.ts`](src/support/matchers.ts) |

**Three problems behind these tests**

* **A form that lost the first name typed.** The store's side menu removes the focus from the active field while it loads, so the text never got in. The Page Object now waits for the menu to settle, instead of typing again → [`HeaderComponent.ts`](src/pages/HeaderComponent.ts)
* **Screenshots that changed with no change in the page.** Google Fonts sometimes sends another build of the same font: in 4,672 page loads, every odd image came with that file. The tests now serve recorded fonts, and the tolerance went from 20 pixels to 0 → [`webFonts.ts`](src/support/webFonts.ts)
* **A stopped clock that sometimes failed to stop.** The installed clock keeps running, so pausing it at its own start time could mean going back in time: 5 failures in 24 runs on Firefox. Pausing at a later time fixed it: 48 runs, no failure → [`dynamic-catalog.spec.ts`](tests/ui/dynamic-catalog.spec.ts)

The third fix, in code:

```ts
// Later than the start on purpose: the installed clock runs until it is stopped, and it cannot go back.
await page.clock.install({ time: new Date('2026-12-23T12:00:00Z') });
await page.clock.pauseAt(new Date('2026-12-23T13:00:00Z'));

// From here time only passes when the test says so: no sleep, no real 2-second wait.
await page.clock.runFor(1_999); // still the same product
await page.clock.runFor(1); // the next one
```

---

## 🔍 Code Tour

* **[src/fixtures/ui.ts](src/fixtures/ui.ts):** the single entry point of UI specs — injects Page Objects, the `inspector` and the auto fixture that records every failure.
* **[src/fixtures/api.ts](src/fixtures/api.ts):** the API entry point — a worker-scoped `APIRequestContext` shared by each worker's tests and an `apiMode` option fixture that the `api-mock` / `bdd-api-mock` projects set to run the same specs hermetically.
* **[src/support/failureTrace.ts](src/support/failureTrace.ts) + [domProbe.ts](src/support/domProbe.ts):** on failure, rebuilds each locator quoted in the error and reports whether it exists, Playwright's visible/enabled verdict, **why it is hidden** (`display`, `hidden`, `aria-hidden`, zero size, off-viewport), what covers it and which ancestor clips it.
* **[src/support/failureClassifier.ts](src/support/failureClassifier.ts) + [failureArtifacts.ts](src/support/failureArtifacts.ts):** classifies into 9 root causes, refines "not found" vs "hidden" using the trace, masks secrets and writes per-session artifacts.
* **[src/support/inspector.ts](src/support/inspector.ts):** discovery helpers to inspect an element, snapshot the DOM or one component — no DevTools, no forced failures.
* **[src/api/schemas.ts](src/api/schemas.ts) + [src/support/contract.ts](src/support/contract.ts):** strict runtime contracts with a typed `assertContract`.
* **[src/support/matchers.ts](src/support/matchers.ts):** `expect.extend` with domain matchers — `toMatchSchema` (strict Zod contract) and `toShowAmount` (web-first money check, used with `expect.soft` on checkout totals).
* **[src/support/step.ts](src/support/step.ts):** `@step` decorator — every Page Object and `UsersApi` action is a boxed `test.step`, so reports read as domain actions (`InventoryPage.addToCart`, `PUT /users/1`) and failures point to the spec line.
* **[src/pages/HeaderComponent.ts](src/pages/HeaderComponent.ts):** shared header component, including the documented handling of SauceDemo's side-menu race.
* **[tests/ui/checkout.spec.ts](tests/ui/checkout.spec.ts):** totals verified against an independent catalog oracle.

---

## 🏗️ Architecture

```mermaid
graph TD
    subgraph "Execution"
        CFG[playwright.config.ts] --> SETUP[setup project: login once]
        SETUP -->|storageState| UI[chromium / firefox / webkit]
        CFG --> API[api project: no browser]
        FEAT[features/*.feature] -->|bddgen| BDD[bdd-chromium / bdd-chromium-guest / bdd-api]
    end

    subgraph "Test layer"
        SPEC[tests/ui · tests/api] --> FIX[fixtures: ui.ts / api.ts]
        STEPS[BDD steps] -->|mergeTests| FIX
        FIX --> POM[Page Objects · HeaderComponent]
        FIX --> SOM[UsersApi Service Object]
        SOM -->|apiMode: real| REAL[JSONPlaceholder]
        SOM -->|apiMode: mock| MOCK[MockUsersBackend: recorded fixture]
        SOM --> ZOD[Zod strict contracts]
        SPEC --> DATA[catalog oracle · Faker factories]
    end

    subgraph "Failure observability"
        FIX --> DIAG[auto fixture: failureDiagnostics]
        DIAG --> CLS[9-category classifier]
        DIAG --> TRACE[failure trace: locator probes, network, console]
        TRACE -->|refines| CLS
        DIAG --> ART[reports/failures · reports/trace per SESSION_LABEL]
    end
```

---

## 🧪 Test Distribution

| Spec | Scope | Tests |
| :--- | :--- | :---: |
| `tests/ui/login.spec.ts` | valid/locked/invalid login, required fields, direct-access guard, 5 security payloads (no JS dialog may open) | 12 |
| `tests/ui/inventory.spec.ts` | catalog vs oracle, 3 sort orders, logout with session invalidation | 5 |
| `tests/ui/cart.spec.ts` | add/remove from both pages, badge, button state, persistence after reload | 6 |
| `tests/ui/checkout.spec.ts` | full purchase, item total / 8% tax / total oracle, 3 required fields, receipt PDF download | 6 |
| `tests/ui/a11y.spec.ts` | axe scan vs the measured baseline + ARIA structure snapshot, 6 flow pages | 12 |
| `tests/ui/visual.spec.ts` | full-page screenshots per browser, footer masked (Linux baselines) | 6 |
| `tests/ui/personas/*.spec.ts` | special SauceDemo users as known defects (`persona` option): problem, error, performance glitch, visual | 23 |
| `tests/ui/dynamic-catalog.spec.ts` | Dynamic Catalog: random-delay spinner and slider on a stopped clock (`page.clock`), lazy-loaded cards | 5 |
| `tests/ui/context.spec.ts` | context emulation: footer year per time zone (`timezoneId` + `page.clock`), offline cart and page loads | 4 |
| `tests/ui/network.spec.ts` | network control: deep-link 404, no images, no app bundle, `page.route` vs `context.route`, HAR replay with zero live requests | 5 |
| `tests/ui/mobile.spec.ts` | Pixel 7 + iPhone 15 (also run `@smoke`): single-column catalog, full-width menu by tap | 2 |
| `tests/extra/*.spec.ts` | the-internet on Chromium: upload + file chooser, nested frames + editor iframe, alert / confirm / prompt, new tab, shadow DOM, hover, HTTP Basic auth, geolocation, overlay closed by `addLocatorHandler` | 13 |
| `tests/perf/journey.spec.ts` | `@perf` (Chromium, 1 worker): inventory navigation/paint budget, purchase journey plain and on a throttled network, sort on a 4× slower CPU | 4 |
| `tests/perf/glitch-user.spec.ts` | `@perf`: the `performance_glitch_user` busy loop seen as a 5 s long task that fails the inventory budget | 1 |
| `tests/api/users.spec.ts` | GET list/one/404, POST, PUT, PATCH, DELETE with strict contracts | 7 |
| `tests/unit/failureClassifier.spec.ts` | failure classifier fed with real error messages (no browser) | 11 |
| `tests/unit/mockUsersBackend.spec.ts` | mock backend pinned to the measured API behavior, quirks included (no network) | 9 |
| `tests/unit/matchers.spec.ts` | domain matchers: `toMatchSchema` and `toBeWithinBudget` pass/fail/negation, failures still classified | 7 |
| `tests/unit/summaryReporter.spec.ts` | CI step summary: totals, per project, failures by classifier category, retries, missing blobs, escaping | 8 |
| `tests/unit/discovery.spec.ts` | discovery tools: `data-test` extraction and cross-check, API route audit, coverage ranges | 6 |
| `features/guest/login.feature` | BDD v2: login, required fields, 5 security payloads (no JS dialog may open) — Chromium | 10 |
| `features/ui/cart.feature` | BDD v2: add/remove, badge, button state — Chromium | 5 |
| `features/ui/checkout.feature` | BDD v2: purchase, empty-info error — Chromium | 2 |
| `features/api/user_api.feature` | BDD v2: GET list, POST, PUT, DELETE with strict contracts | 4 |
| **Total** | UI, phones, extra, performance, API, unit and BDD | **173** <!-- R-COUNT --> |

### 🐞 App defects found by this suite

| Defect (SauceDemo) | Evidence | Test-side handling |
| :--- | :--- | :--- |
| Side menu opened right after page load is hidden again by a late `hidden` attribute | `aria-hidden="false"` + `hidden="true"` on the same node; the library applies `hidden` 70–600 ms after load | `HeaderComponent.openMenu()` waits for the menu's settled state |
| First checkout field filled right after arrival loses its text | The side menu removes the focus from the active field while it mounts: text lost 12/12 when forced on WebKit and Firefox, 0/12 on Chromium | `HeaderComponent.waitUntilSettled()` before the first field is filled |

---

## 🩺 Failure Diagnostics

Every failed test produces, under `reports/` (namespaced by `SESSION_LABEL`, so parallel sessions never collide):

| Artifact | Content |
| :--- | :--- |
| `failures/<label>/last-failure.log` | category, cause, recommended action, test, URL and replay command |
| `failures/<label>/failures.log` | consolidated run with a category summary on top |
| `failures/<label>/last-failure-dom.html` | the real, sanitized DOM at the moment of failure |
| `trace/last.json` | browser/window state, last 80 requests, app console errors and a probe of every locator in the error |

Example (real case found while building this suite):

```text
[ELEMENT_NOT_ACTIONABLE] Element is in the DOM but hidden: getByTestId('logout-sidebar-link')
  (zero size (0x0); display:none on div.bm-menu-wrap; hidden attribute on div.bm-menu-wrap)
```

---

## ⚙️ Getting Started

```bash
git clone https://github.com/Kal9941/playwright-e2e-suite.git
cd playwright-e2e-suite
npm ci
npx playwright install --with-deps
```

Optional: copy `.env.example` to `.env` to override `BASE_URL`, `API_URL` or `SAUCE_PASSWORD`.

| Command | What it does |
| :--- | :--- |
| `npm test` | full suite: bddgen + setup + 3 browsers + API + unit + BDD |
| `npm run test:chromium` | UI on Chromium only |
| `npm run test:api` | API only (real JSONPlaceholder) |
| `npx playwright test --project=api-mock --project=bdd-api-mock` | API + BDD-API against the hermetic mock backend (`apiMode: 'mock'` projects; `USE_MOCKS=true` flips the default of the other API projects) |
| `npm run mocks:record` | refresh the mock fixture from the real API (strict contract checked first) |
| `npm run har:record` | re-record the SauceDemo HAR replayed by `network.spec.ts` (Chromium, images left out) |
| `npm run scan:elements` | live SauceDemo bundle `data-test` ids vs the Page Objects (fails when a used id is gone) |
| `npm run audit:routes` | every `UsersApi` method has a caller in the API specs or BDD steps |
| `npm run schema:drift` | live JSONPlaceholder `/users` endpoints vs the strict Zod contracts |
| `JS_COVERAGE=1 npx playwright test --project=chromium` then `npm run coverage:report` | % of the bundle the UI suite executes and the `data-test` ids it never reaches |
| `npm run test:unit` | framework unit tests (classifier) |
| `npm run test:extra` | browser capabilities on the-internet (Chromium) |
| `npm run test:perf` | performance budgets (`perf` project, Chromium, one worker) |
| `npm run perf:load` | k6 load test on JSONPlaceholder `GET /users` (needs [k6](https://grafana.com/docs/k6/latest/set-up/install-k6/)) |
| `npm run test:bdd` | generate tests from `features/` and run the BDD layer (Chromium + API) |
| `npm run test:smoke` | critical path only (`@smoke`), across every project incl. BDD |
| `npm run test:a11y` | axe + ARIA structure checks (`@a11y`) |
| `npm run test:visual` | screenshot comparison (`@visual`, Linux only) |
| `npm run test:mobile` | `@smoke` + `@mobile` on Pixel 7 (Chromium) and iPhone 15 (WebKit) |
| `npm run test:security` / `test:contract` | security payloads (`@security`) / strict API contracts (`@contract`) |
| `npx playwright test --grep-invert @known-defect` | everything except tests that cross a measured app defect |
| `npx playwright test tests/ui/cart.spec.ts --project=chromium --ui` | one spec in UI mode |
| `npm run report` | open the HTML report |
| `npm run typecheck` | TypeScript strict check |
| `npm run docs:lint` | validate `.agents/` (hot/cold rules) |

---

## 🔄 CI/CD

`.github/workflows/playwright.yml` runs on every push and pull request to `main` (and on demand):
1. **Quality gates:** `typecheck` + `docs:lint` + framework unit tests + `audit:routes`.
2. **PR gate** (pull requests only): `--only-changed=origin/main` on Chromium runs just the specs a PR touches, next to the full matrix, for an early answer.
3. **API job** (real), **API mock job** (`api-mock` + `bdd-api-mock` projects with an unreachable `API_URL`, so nothing can leak to the network), **BDD job** (`bddgen` + the Gherkin layer on Chromium and API) a **mobile job** (Pixel 7, iPhone 15), an **extra-target job** (the-internet, Chromium) and a **performance job** (`perf` project, one worker) next to a **UI matrix** (Chromium × 2 shards, Firefox and WebKit × 3) in parallel. Each job writes a `blob` report (`BLOB_REPORT=<job>`) and uploads failure evidence only when it fails.
4. **Merge job:** `npx playwright merge-reports --config merge.config.ts` turns every blob into one HTML + JUnit report and writes a Markdown summary (totals, per project, failures by classifier category; marked *incomplete* with the job names when a job died before uploading its blob) to the run page via [summaryReporter.ts](src/support/reporters/summaryReporter.ts). The JUnit XML, retries included, stays for 90 days in the artifact `junit`, as the history of each test.
5. **Allure report:** the same blobs become an Allure report (an artifact on every run). A push to `main` publishes it with its trend history to [GitHub Pages](https://kal9941.github.io/playwright-e2e-suite/), failures included. The framework unit tests are not in it.
6. **API load job:** k6 on `GET /users` (p95 < 500 ms, < 1% errors) with its table in the step summary; a breached threshold is a warning (third-party target), a run that never reached the API is red ([run-k6.sh](scripts/run-k6.sh)).
7. **Visual baselines** (manual): *Run workflow* with `update_snapshots` regenerates the Linux screenshots per browser as an artifact, committed after review; the normal suite is skipped in that mode.

Browser jobs run in the official Playwright Docker image, at the version in `package-lock.json`, so they do not install browsers or system packages.

`.github/workflows/discovery.yml` runs daily (06:00 UTC) and on demand: `scan:elements`, `schema:drift` and the JS coverage of the UI suite on Chromium, each with its report in the step summary.

---

## 🤖 AI Agent Governance (`.agents/`)

AI coding agents work on this repository under the [Agents Context Framework](https://github.com/Kal9941/agents-context-framework): rules, system facts, backlog and history live in four files, each split into a hot part read at every session start and a cold part opened on demand.

| File | Holds |
| :--- | :--- |
| [`AGENTS.md`](.agents/AGENTS.md) | operating rules with stable anchors (`[R-*]`): evidence before any fix, a diagnostic budget, isolated runs, the README standard |
| [`PROJECT_CONTEXT.md`](.agents/PROJECT_CONTEXT.md) | architecture, measured API contracts and the canonical test inventory |
| [`ROADMAP.md`](.agents/ROADMAP.md) | prioritized backlog (P0–P2) and session coordination |
| [`LOGS.md`](.agents/LOGS.md) | what was validated and delivered, and what was removed on purpose |

Session skills in `.agents/skills/`: `init-project-context`, `update-context`, `pre-commit`. `npm run docs:lint` checks the structure in CI.

---

## 🔮 Roadmap

* [x] **v1.0 — Foundation:** POM + fixtures, 4 domains, strict API contracts, failure tooling, cross-browser CI.
* [x] **v2.0 — BDD & mocks:** `playwright-bdd` layer with the 21 Cypress scenarios (`features/`); hermetic API mock mode (`USE_MOCKS`) built from measured responses.
* [x] **v3.0 — Playwright feature depth:** five phases, each one exercising more of Playwright inside real-domain tests:
  * **F1 Runner foundation:** tags, boxed steps, custom matchers, soft/poll assertions, worker and option fixtures, sharding + merged reports.
  * **F2 Quality layers:** accessibility (axe + ARIA snapshots), visual baselines, special SauceDemo users, device emulation.
  * **F3 Network & API:** route fulfill/abort, HAR record/replay, schema drift and discovery tools, JS coverage.
  * **F4 Browser capabilities:** downloads, uploads, frames, dialogs, popups, auth, geolocation and more on an extra public target.
  * **F5 Performance & diagnostics:** k6 load job, Performance API budgets, CDP throttling, checkout input race root cause.

---

## 👤 Author

**Klismam Monteiro** — QA Automation Engineer
* **LinkedIn:** [klismam-monteiro](https://www.linkedin.com/in/klismam-monteiro-17bb37201)
* **GitHub:** [@Kal9941](https://github.com/Kal9941)
* **Email:** [klismammonteiro1994@gmail.com](mailto:klismammonteiro1994@gmail.com)

**License:** distributed under the MIT License — see [LICENSE](LICENSE).
