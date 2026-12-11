# P1-01 · Special SauceDemo users (personas) — design (short)

> 2026-12-11 · v3 phase F2 · backlog body: `.agents/ROADMAP.md` §5 P1-01.

## Intent
Characterize the 4 special SauceDemo users as **known defects**: each test proves the defect exists
today (`@known-defect` + annotation), with expected values from the catalog oracle and from the
rules in the app source, so a fix on the site turns the test red on purpose.

## Evidence
- Measured on the real site (throwaway `zz-p1-01-measure`, deleted), Chromium + WebKit, 2 runs.
- Rules confirmed in the official source `saucelabs/sample-app-web` @ 57bb99c (2026-12-06):
  problem/error users act by product **id parity** (odd: add fails; even: remove fails);
  problem: `sl-404` images, sort no-op, product link id+1, About → `/error/404`, last name typed
  into first name, overview item total doubled, Finish keeps the cart; error: sort alert,
  add/remove throw, detail description fallback, last name TypeError but Continue passes, Finish
  throws (`cesetRart`); glitch: 5 s busy loop on every inventory render; visual: random displayed
  prices (catalog charged), first image `sl-404`, cart icon absolute `top: 40px`, menu icon
  rotated 3°, 6th Add button misaligned, cart Checkout button absolute.

## Decisions (operator)
- `persona` option fixture + worker-scoped login overriding `storageState` (P1-06 decision).
- Triage 2026-12-11: every proposed group approved (23 tests, below).

## Design
- `src/data/products.ts`: add the SauceDemo `id` per product (oracle for the parity rules).
- `src/data/users.ts`: `type Persona = keyof typeof USERS` minus `lockedOut`.
- `src/fixtures/ui.ts`: worker option `persona` (default `'standard'`); worker fixture
  `personaState` logs in once per worker (UI, `LoginPage`) and saves
  `playwright/.auth/<label>/<persona>-w<worker>.json` (removed by the `cleanup` teardown);
  `storageState` override returns it for non-standard personas.
- New Page Object `ProductPage` (`/inventory-item.html`): name, description. `InventoryPage`:
  image file names, open product. `HeaderComponent`: about link, menu icon. `CartPage`: checkout
  button already there.
- Specs `tests/ui/personas/{problem,error,performance-glitch,visual}-user.spec.ts`, one
  `test.use({ persona })` each; tests `@known-defect` with a `known-defect` annotation naming the
  source rule.
- Timing (`[R-TIMELESS]`): glitch login measured against a `standard_user` login in the same
  test; asserted gap ≥ 4 s (source: 5 s busy loop), never a fixed absolute boundary.
- Layout (visual user) asserted **within the page**: cart icon vs menu button row, 6th vs 4th Add
  button column, Checkout button vs cart footer — no second login.
- `visual_user` screenshot: `@visual`, Linux only, prices masked; CI update mode uploads its
  snapshot folder too.

## Counts
problem 9 · error 6 · glitch 2 · visual 6 = 23 tests → 128 tests; +69 executions → 266 (+11 mock = 277).
