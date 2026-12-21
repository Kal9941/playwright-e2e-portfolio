import type { NavigationMetrics, ThrottleProfile } from '../support/performance';

/**
 * Performance budgets of the `perf` project (v3 P2-02), in ms. Every number comes from a
 * measurement, never from a guess: change one only from a new measurement and update its comment.
 *
 * Rule: budget = worst observed × 2, network-bound metrics at least worst + 500 ms, rounded up to
 * 50 ms. Local measurement 2026-12-21, Windows, Chromium, N=20 per metric (min/median/max).
 * PROVISIONAL: the CI measurement (≥ 3 runs of the `perf` job) is still pending.
 */
export const PERF_BUDGETS = {
  /** `/inventory.html` load as standard_user (local: see each key). */
  inventoryLoad: {
    ttfb: 750, // 26/27/203
    domContentLoaded: 1_300, // 344/374/630
    load: 1_300, // 345/375/631
    fcp: 1_450, // 408/456/708
    lcp: 1_450, // 416/456/716 · performance_glitch_user: 5460/5484/5660 (must stay over)
  } satisfies NavigationMetrics,
  /** Inventory → add backpack → cart → checkout → complete, no throttling (local 887/946/1312). */
  checkoutJourneyMs: 2_650,
  /** Same journey on `THROTTLE_PROFILES.slowNetwork` (local 2009/2103/2384). */
  throttledSmokeMs: 4_800,
  /** Sort by price high→low on `THROTTLE_PROFILES.slowCpu` (local 48/79/239; unthrottled 17/20/58). */
  cpuSortMs: 500,
};

/** CDP throttling profiles (Chrome DevTools "Fast 3G"-like network; 4× slower CPU). */
export const THROTTLE_PROFILES = {
  slowNetwork: { latencyMs: 150, downloadKbps: 1_600, uploadKbps: 750 },
  slowCpu: { cpuRate: 4 },
} satisfies Record<string, ThrottleProfile>;

/** The busy loop of performance_glitch_user lasts ~5 s (local longest task 5019/5026/5033). */
export const GLITCH_LONG_TASK_MIN_MS = 4_000;
