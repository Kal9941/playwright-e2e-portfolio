/** Public SauceDemo accounts. All of them share the same password (`env.SAUCE_PASSWORD`). */
export const USERS = {
  standard: 'standard_user',
  lockedOut: 'locked_out_user',
  problem: 'problem_user',
  performanceGlitch: 'performance_glitch_user',
  error: 'error_user',
  visual: 'visual_user',
} as const;

export type Username = (typeof USERS)[keyof typeof USERS];

/**
 * Accounts a test can run as through the `persona` option (`test.use({ persona: 'problem' })`).
 * `lockedOut` is left out: it cannot log in, so it has no session to reuse.
 */
export type Persona = Exclude<keyof typeof USERS, 'lockedOut'>;
