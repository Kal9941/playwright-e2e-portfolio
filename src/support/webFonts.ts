import path from 'node:path';
import type { Page } from '@playwright/test';

/** The stylesheet SauceDemo links. Exact on purpose: another font choice must reach the screenshot. */
const STYLESHEET = 'https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=DM+Sans:wght@400;500';
const FONTS_DIR = 'src/mocks/fonts';
/** The Latin files named by the recorded stylesheet: the only ones the pages use. */
const FONT_FILES = [
  'rP2Yp2ywxg089UriI5-g4vlH9VoD8Cmcqbu0-K4.woff2', // DM Sans 400 and 500 (one variable font)
  'aFTU7PB1QTsUX8KYthqQBA.woff2', // DM Mono 400
  'aFTR7PB1QTsUX8KYvumzEYOtbQ.woff2', // DM Mono 500
];
// Font files are cross-origin for the page: without this header the browser rejects them.
const CORS = { 'access-control-allow-origin': '*' };

/**
 * Serves the recorded Google Fonts files. Google answers a few percent of the requests with another
 * build of DM Sans (`/l/font?kit=…`) whose medium weight draws slightly differently: that was the
 * screenshot noise of P2-06 (4 672 page loads: the odd image appears exactly with that file, 175/175).
 * Call it before the first navigation of a screenshot test.
 */
export async function pinWebFonts(page: Page): Promise<void> {
  await page.route(
    (url) => url.href === STYLESHEET,
    (route) => route.fulfill({ path: path.join(FONTS_DIR, 'google-fonts.css'), contentType: 'text/css', headers: CORS }),
  );
  for (const file of FONT_FILES) {
    await page.route(
      (url) => url.host === 'fonts.gstatic.com' && url.pathname.endsWith(`/${file}`),
      (route) => route.fulfill({ path: path.join(FONTS_DIR, file), contentType: 'font/woff2', headers: CORS }),
    );
  }
}
