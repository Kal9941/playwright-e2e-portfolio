/**
 * What SauceDemo fetches over the network (measured 2026-12-11, P1-09): one HTML document, one hashed
 * JS bundle, one hashed CSS bundle, product images under `/assets/` and Google Fonts. No XHR/fetch:
 * the catalog ships inside the bundle and the cart lives in localStorage.
 *
 * Patterns stay hash-agnostic so a redeploy of the site does not break them.
 */
export const SAUCE_ASSETS = {
  /** Every request to the site itself (document, bundles, images). */
  site: /^https:\/\/www\.saucedemo\.com\//,
  /** The application bundle: without it nothing renders. */
  appBundle: /\/assets\/index-[\w-]+\.js$/,
  /** Product and UI images (`.jpg` products, `.png` icons). */
  images: /\/assets\/[\w.-]+\.(jpg|png)$/,
  /**
   * PWA metadata the browser itself fetches, not the app: Firefox asks for `manifest.json`, WebKit for
   * `icon-192x192.png`, Chromium for neither (measured 2026-12-11). A Chromium-recorded HAR lacks them.
   */
  browserMetadata: /\/(manifest\.json|icon-\d+x\d+\.png)$/,
} as const;

/** Recorded site session for `routeFromHAR` (no images): refresh with `npm run har:record`. */
export const SAUCE_HAR_FILE = 'src/mocks/saucedemo-session.har';
