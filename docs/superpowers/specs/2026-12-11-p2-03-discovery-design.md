# P2-03 · Discovery tools (v3 F3) — design

Approved by the operator on 2026-12-11 (CI placement: `audit:routes` in the quality gates, the rest in a scheduled workflow).

## Intent
Catch drift and gaps that no single test run shows: a `data-test` the Page Objects use disappearing from
the live site, an API method nobody tests, the live API leaving its contract between pushes, and the parts
of the app the UI suite never reaches.

## Measured (2026-12-11)
- Bundle: 551 KB, no source map (`.map` → 404); 77 exact + 8 template `data-test` ids (`"data-test":` on elements, `testId:` on its Button/Input components); some ids composed elsewhere (`add-to-cart` + slug).
- Page Objects use 47 ids, none missing; 47 bundle ids are used by no Page Object.
- `UsersApi`: 6 endpoint methods, all called (PATCH only by `users.spec`).
- Live API: all 7 route/schema pairs of `users.spec` hold.
- Chromium UI suite: 44.9% of the bundle bytes executed; render code of 68/83 ids reached; never: the whole Dynamic Catalog area.

## Approaches
1. **Pure logic + thin Node scripts + scheduled workflow (chosen):** extraction/cross-check in `src/support/discovery/` (unit-tested, no relative imports so `node *.mts` loads it), one script per tool, `audit:routes` in the PR/push quality gates (static, fast), the live-dependent tools daily.
2. Everything in the main workflow: slower PRs and red builds caused by the site or the API changing, not by the push.

## Design
- `scan:elements` (`scripts/scan-elements.mts`): today's bundle from the home page; exit 1 when a Page Object id is gone; unused ids listed. A Page Object template counts as found by bundle template prefix, by an exact id with that prefix/suffix, or by its prefix as a bundle string literal (composed ids).
- `audit:routes` (`scripts/audit-routes.mts`): `@step` endpoint methods of `UsersApi` × `usersApi.<method>(` in `tests/api` and `features/steps`; exit 1 on a method without caller or when the pattern matches nothing.
- `schema:drift` (`scripts/schema-drift.mts`): the 7 route/status/schema pairs of `users.spec.ts` against the live API, every mismatch collected; exit 1 on drift.
- JS coverage: auto fixture `jsCoverage` (`JS_COVERAGE=1`, Chromium only) saves each test's executed ranges + the bundle source under `reports/coverage/`; `coverage:report` merges them (V8 innermost range wins), reports % bytes and ids that ran / never ran; informational only.
- `.github/workflows/discovery.yml`: daily 06:00 UTC + manual; jobs scan-elements, schema-drift, js-coverage; reports in the step summary and artifacts.
- Tests: `tests/unit/discovery.spec.ts`, 6. Counts: 139 → 145 tests; 305 → 311 executions; 322 with mock.
