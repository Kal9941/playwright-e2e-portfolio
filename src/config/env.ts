import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ quiet: true });

/**
 * Runtime environment contract.
 * Every variable is validated once at startup, so a typo in `.env` fails fast
 * with a readable message instead of surfacing later as a confusing test failure.
 */
const EnvSchema = z.object({
  BASE_URL: z.url().default('https://www.saucedemo.com'),
  API_URL: z.url().default('https://jsonplaceholder.typicode.com'),
  // v3 P1-10: second UI target for the browser capabilities SauceDemo does not have (`extra` project).
  EXTRA_URL: z.url().default('https://the-internet.herokuapp.com'),
  SAUCE_PASSWORD: z.string().min(1).default('secret_sauce'),
  // API transport (AGENTS.md [R-MOCK]): false = real JSONPlaceholder (default, catches contract drift);
  // true = hermetic in-memory backend built from recorded responses. UI always hits SauceDemo.
  USE_MOCKS: z.stringbool().default(false),
  // P2-03: record Chromium JS coverage of the SauceDemo bundle per UI test (`npm run coverage:report`).
  JS_COVERAGE: z.stringbool().default(false),
});

const parsed = EnvSchema.safeParse(process.env);

if (!parsed.success) {
  throw new Error(`Invalid environment configuration:\n${z.prettifyError(parsed.error)}`);
}

export const env = parsed.data;
