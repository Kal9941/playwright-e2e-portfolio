# P2-01 · Accessibility and visual checks — design (short)

> 2026-12-11 · v3 phase F2 (first item) · backlog body: `.agents/ROADMAP.md` §5 P2-01.

## Intent
Three quality layers over the 6 SauceDemo pages of the purchase flow (login, inventory, cart,
checkout-info, checkout-overview, checkout-complete): axe scan, ARIA structure, pixels. Each
layer runs inside real-domain navigation, not as an isolated showcase.

## Measured first (`[R-REAL]`, 2026-12-11, throwaway `zz-p2-01-measure`, deleted)
- axe, identical on Chromium/Firefox/WebKit, all `moderate`: every page `page-has-heading-one`;
  login also `region` (`.login_logo` outside a landmark).
- `ariaSnapshot()` byte-identical across the 3 browsers. Only dynamic text: footer `© <year>`.

## Decisions (operator, 2026-12-11)
- `@axe-core/playwright` dev dependency.
- Tags `@a11y` (axe + ARIA) and `@visual` (screenshots); npm `test:a11y`, `test:visual`.
- Screenshot baselines generated on Linux by CI only: `workflow_dispatch` input
  `update_snapshots=true` runs `--grep @visual --update-snapshots` per browser and uploads the
  PNGs as an artifact; committing them is a reviewed step. Off Linux, visual tests skip with a reason.

## Design
- `src/support/a11y.ts` — `A11yScanner(page)` with `@step() violations(): Promise<string[]>`
  (sorted unique axe rule ids). Injected as UI fixture `a11y`.
- `src/data/a11yBaseline.ts` — `A11Y_BASELINE: Record<FlowPage, readonly string[]>` from the
  measurement. Assertion is **exact**: a new violation fails; a fixed one fails too, so the
  baseline is updated on purpose. Axe tests carry `@known-defect` + a `known-defect` annotation.
- `BasePage` getters `main` (`getByRole('main')`) and `footer` (`getByRole('contentinfo')`).
- `tests/ui/a11y.spec.ts` (`@a11y`): per page, axe vs baseline + `toMatchAriaSnapshot` of `main`
  in `<page>.aria.yml`. Aria path template has no project/platform (measured identical).
- `tests/ui/visual.spec.ts` (`@visual`): per page, full-page `toHaveScreenshot` with the footer
  masked; default path template keeps project + platform.
- Login cases use an empty `storageState` (as `login.spec.ts`).
- Workflow: input `update_snapshots`; job `visual-baselines` (3 browsers) only in that mode;
  every other test job and `merge` skipped in that mode.

## Non-goals
- No `stylePath`: nothing noisy measured besides the footer (masked). `visual_user` stays P1-01.

## Counts
+18 tests (6 axe + 6 ARIA + 6 visual) → 105 tests; +54 executions → 197 (+11 mock = 208).
