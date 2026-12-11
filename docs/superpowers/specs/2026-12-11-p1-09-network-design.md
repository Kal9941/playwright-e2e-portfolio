# P1-09 · Network control on SauceDemo (v3 F3) — design

Approved by the operator on 2026-12-11.

## Intent
Show Playwright's network control (`route.abort`, `routeFromHAR`, `waitForResponse`/`waitForEvent`, route
scope) on SauceDemo, with each test asserting something the site really does (`[R-REAL]`, `[R-MOCK]`).

## Measured on the live site (2026-12-11, same on the three engines)
| Candidate | Behavior | Kept |
|---|---|---|
| Traffic | no XHR/fetch: document, one JS bundle (~550 KB), one CSS bundle, `/assets/` images, Google Fonts | — |
| Deep link | `/inventory.html` and `/cart.html` answer 404; the SPA renders anyway | yes (`@known-defect`) |
| Images aborted | 6 broken images; catalog and cart keep working | yes |
| App bundle aborted | `#root` empty, nothing renders | yes |
| CSS aborted | unstyled (serif font, 8 px margin), DOM intact | no (weak assertion) |
| Google Fonts aborted | nothing observable | no |
| `route.continue` with a header | a static host ignores headers; only Playwright itself could be checked (`[R-AFP]`) | no |
| `routeFromHAR` | recorded from `/` (guest login), replays login + catalog + cart with 0 live requests; recorded from `/inventory.html` it renders nothing (404 redirect page) | yes |
| Route scope | `page.route` affects its page only; `context.route` also new pages | yes |
| Browser PWA metadata | Firefox fetches `manifest.json`, WebKit `icon-192x192.png`, Chromium neither | blocked explicitly in the HAR test |

## Approaches
1. **One `network.spec.ts` + HAR recorded by a script (chosen):** desktop browsers, the HAR without images (operator decision) in `src/mocks/`, refreshed by `npm run har:record` like `mocks:record`.
2. HAR recorded inside a test in update mode: simpler to refresh, but a recording run would count as a test and need an env switch.

## Design
- `src/support/sauceAssets.ts`: hash-agnostic URL patterns (`site`, `appBundle`, `images`, `browserMetadata`) and the HAR path.
- `InventoryPage.imageLoadState()`: `{ loaded, broken }` of finished product images (probe for `expect.poll`).
- `tests/ui/network.spec.ts`, 5 tests: deep-link 404; no images; no app bundle; `page.route` vs `context.route`; HAR replay where routes run HAR → images/metadata → tripwire and the tripwire list must stay empty.
- `scripts/record-sauce-har.mts` (`npm run har:record`): Chromium, guest login → inventory → add to cart, images aborted, `updateMode: 'minimal'`. The HAR is ~590 KB, almost all the JS bundle.
- No CI change (the spec runs in the UI matrix). Counts: 134 → 139 tests; 290 → 305 executions; 316 with mock.
