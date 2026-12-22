import type { NavigationMetrics, ThrottleProfile } from '../support/performance';

/**
 * Performance budgets of the `perf` project (v3 P2-02), in ms. Every number comes from a
 * measurement, never from a guess: change one only from a new measurement and update its comment.
 *
 * Rule: budget = worst observed (local or CI) × 2, network-bound metrics at least worst + 500 ms,
 * rounded up to 50 ms. Measured 2026-12-21 on Chromium: local = Windows, N=20 (min/median/max);
 * CI = ubuntu-latest, 3 runs of the `perf` job (run 50855612588, values listed as attempts 1/2/3). CI was faster on
 * every metric, so the local worst case sets each budget.
 * Checked again 2026-12-22 in the CI container (N=5, run 51190369649), worst: ttfb 25 · load 112 · lcp 176 · journey 708 ·
 * throttled 1909-1955 · sort 61. No budget changed.
 */
export const PERF_BUDGETS = {
  /** `/inventory.html` load as standard_user (local: see each key). */
  inventoryLoad: {
    ttfb: 750, // local 26/27/203 · CI 9/8/3
    domContentLoaded: 1_300, // local 344/374/630 · CI 126/133/127
    load: 1_300, // local 345/375/631 · CI 127/134/128
    fcp: 1_450, // local 408/456/708 · CI 228/260/192
    // performance_glitch_user must stay over it: local 5460-5660, CI 5176-5436.
    lcp: 1_450, // local 416/456/716 · CI 228/260/192
  } satisfies NavigationMetrics,
  /** Inventory → add backpack → cart → checkout → complete, no throttling (local 887/946/1312 · CI 610/673/563). */
  checkoutJourneyMs: 2_650,
  /** Same journey on `THROTTLE_PROFILES.slowNetwork` (local 2009/2103/2384 · CI 1945/2010/1896). */
  throttledSmokeMs: 4_800,
  /**
   * Throttling-leak tripwire: the unthrottled journey must stay under it. Fastest throttled journey
   * measured local 2009 · CI 1896; slowest unthrottled local 1312 · CI 673. 1 700 sits between both.
   */
  throttledJourneyFloorMs: 1_700,
  /** Sort by price high→low on `THROTTLE_PROFILES.slowCpu` (local 48/79/239, unthrottled 17/20/58 · CI 74/72/107). */
  cpuSortMs: 500,
};

/** CDP throttling profiles (Chrome DevTools "Fast 3G"-like network; 4× slower CPU). */
export const THROTTLE_PROFILES = {
  slowNetwork: { latencyMs: 150, downloadKbps: 1_600, uploadKbps: 750 },
  slowCpu: { cpuRate: 4 },
} satisfies Record<string, ThrottleProfile>;

/** The busy loop of performance_glitch_user lasts ~5 s (longest task local 5019/5026/5033 · CI 5026/5021/5016). */
export const GLITCH_LONG_TASK_MIN_MS = 4_000;
