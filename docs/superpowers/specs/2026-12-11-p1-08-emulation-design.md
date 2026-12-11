# P1-08 · Device and context emulation (v3 F2) — design

Approved by the operator on 2026-12-11.

## Intent
Show Playwright's device and context emulation on SauceDemo with one real assertion per option. An
option the site does not react to is left out rather than faked (`[R-REAL]`).

## Measured on the live site (2026-12-11)
| Option | Behavior | Kept |
|---|---|---|
| Mobile `devices` (Pixel 7 on Chromium, iPhone 15 on WebKit) | single-column catalog (desktop: two), no horizontal scroll; side menu 412 px = full viewport (desktop 300 px); sort, cart and menu usable by tap; purchase flow completes | yes |
| `timezoneId` + `page.clock` | footer `© {local year}`: at 2026-12-31 12:00 UTC, `Pacific/Kiritimati` shows 2027, `Pacific/Pago_Pago` 2026 | yes |
| `context.setOffline` | no service worker; SPA navigation and the cart (localStorage) keep working; a full page load (`goto`) rejects on all 3 engines; `reload` diverges (Chromium rejects and blanks, WebKit rejects and keeps the page, Firefox resolves with a 404 and keeps the page) | yes (`goto`, not `reload`) |
| `locale` | the app formats in `en-US` whatever the locale | no |
| `colorScheme`, `reducedMotion` | no CSS reacts to them | no |
| Receipt PDF (`generate-pdf-order`) | real download, date in the browser time zone | moved to P1-10 (operator decision) |

## Approaches
1. **Two mobile projects + context spec (chosen):** `mobile-chrome` / `mobile-safari` projects run `@smoke` + `@mobile`; desktop projects skip `@mobile`; context options in a spec on the 3 desktop projects; own CI job.
2. A single mobile spec with `test.use(device)` on the current projects: no new projects, but `defaultBrowserType` cannot change per file and Firefox has no `isMobile`, so it would need skips per browser.

## Design
- `playwright.config.ts`: `mobileProject(name, device)` — `testDir: ./tests/ui`, `grep: /@smoke|@mobile/`, depends on `setup`, same `storageState`; desktop `uiProject` gets `grepInvert: /@mobile/`.
- `tests/ui/mobile.spec.ts` (`@mobile`, 2 tests): catalog in one column without horizontal scroll (items share x, width relative to the viewport); side menu opened by tap covers the viewport width and logs out.
- `tests/ui/context.spec.ts` (3 desktop browsers, 4 tests): footer year follows the time zone (2 zones, oracle from `Intl.DateTimeFormat` in Node); offline cart and SPA navigation; offline full page load fails and recovers online.
- Page Objects: `BasePage.hasHorizontalScroll()`, `BasePage.isOnline()`, `HeaderComponent.menu` (public) and `tapLogout()`.
- CI: job `mobile` (matrix `mobile-chrome`, `mobile-safari`, no shards), blobs `mobile-chrome`, `mobile-safari` in `EXPECTED_BLOBS`; script `test:mobile`.
- Counts: 128 → 134 tests; 266 → 290 executions (+12 context, +12 mobile: 4 `@smoke` + 2 `@mobile` × 2 devices); 301 with mock.
