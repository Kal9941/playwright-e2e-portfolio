# P1-10 · Browser capabilities on an extra target (v3 F4) — design

Approved by the operator on 2026-12-11 (selection: receipt PDF, upload + file chooser, frames, dialogs,
new tab, shadow DOM, hover + basic auth, geolocation, overlay via `addLocatorHandler`; drag-and-drop and
the-internet's download list left out).

## Intent
Cover the browser capabilities SauceDemo does not expose, on a second public target, without diluting the
main domain; and use SauceDemo's one real download (the receipt PDF).

## Measured (2026-12-11)
- the-internet: the 23 candidate pages answer 200 (`/basic_auth` 401 without credentials); loads up to ~11 s.
- Same results on Chromium, Firefox and WebKit for upload, chooser, frames, dialogs, new tab, shadow DOM,
  hover, basic auth, geolocation, entry ad; drag-and-drop never completes on WebKit.
- SauceDemo receipt: ~2.8 KB `%PDF-1.3`, named `swag-labs-order-<UTC timestamp>.pdf` (fixed clock, any time zone).

## Approaches
1. **Own project `extra`, Chromium only (chosen):** the capabilities are Playwright's, measured identical
   on the 3 engines; one job, longer budgets for a slower host.
2. Same specs on the 3 desktop browsers: 39 executions for no new signal and a slower CI.

## Design
- `EXTRA_URL` in `env.ts` (default `https://the-internet.herokuapp.com`); project `extra` (`tests/extra`,
  Desktop Chrome, 60 s test, 15 s action, 30 s navigation); fixture `src/fixtures/extra.ts` with the Page
  Objects of `src/pages/extra/` and the same failure diagnostics; CI job `extra` with its blob in `EXPECTED_BLOBS`.
- Selectors: the site has no `data-test`: roles/text first, an element id or `frame[name]` only where none exists.
- Specs: `files.spec` (2), `page-structure.spec` (7), `interaction.spec` (4); receipt test in `checkout.spec`
  (`receipt` describe, `Pacific/Kiritimati` + fixed clock → exact UTC file name, `%PDF-` header, > 1 KB).
- Counts: 145 → 159 tests; 311 → 327 executions; 338 with mock.
