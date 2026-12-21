import type { CDPSession, Page } from '@playwright/test';
import { step } from './step';

/** Timings of the last document load, in ms from navigation start (v3 P2-02). */
export interface NavigationMetrics {
  ttfb: number;
  domContentLoaded: number;
  load: number;
  fcp: number;
  lcp: number;
}

/** CDP throttling: network conditions, or a CPU slowdown factor (Chromium only). */
export type ThrottleProfile = { latencyMs: number; downloadKbps: number; uploadKbps: number } | { cpuRate: number };

interface PerfWindow {
  __perf?: { lcp?: number; longTasks: number[] };
}

/** How long to wait, after `load`, for the first largest-contentful-paint entry. */
const LCP_WAIT_MS = 3_000;

/**
 * Browser-side performance probe: Performance API entries and CDP throttling. Specs read numbers
 * from it and assert them with `toBeWithinBudget`; `page.evaluate` and CDP never appear in a spec.
 */
export class PerfProbe {
  private cdp: CDPSession | undefined;

  constructor(private readonly page: Page) {}

  /**
   * Registers the observers before the next navigation: LCP is buffered by the browser, but
   * `longtask` entries are only kept for an observer that already exists. Call it before `goto`.
   */
  @step()
  async observe(): Promise<void> {
    await this.page.addInitScript(() => {
      const perf = { lcp: undefined as number | undefined, longTasks: [] as number[] };
      (window as PerfWindow).__perf = perf;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) perf.lcp = entry.startTime;
      }).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) perf.longTasks.push(entry.duration);
      }).observe({ type: 'longtask', buffered: true });
    });
  }

  /** Navigation and paint timings of the current document; throws when an entry is missing. */
  @step()
  async navigation(): Promise<NavigationMetrics> {
    await this.page.waitForLoadState('load');
    await this.page
      .waitForFunction(() => (window as PerfWindow).__perf?.lcp !== undefined, undefined, { timeout: LCP_WAIT_MS })
      .catch(() => undefined); // a missing LCP is reported below, by name
    const raw = await this.page.evaluate(() => {
      const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
      const fcp = performance.getEntriesByName('first-contentful-paint')[0];
      return {
        ttfb: nav?.responseStart,
        domContentLoaded: nav?.domContentLoadedEventEnd,
        load: nav?.loadEventEnd || undefined,
        fcp: fcp?.startTime,
        lcp: (window as PerfWindow).__perf?.lcp,
      };
    });
    const metrics = {} as NavigationMetrics;
    for (const key of Object.keys(raw) as (keyof NavigationMetrics)[]) {
      const value = raw[key];
      if (value === undefined) throw new Error(`PerfProbe: no ${key} entry on ${this.page.url()}`);
      metrics[key] = Math.round(value);
    }
    return metrics;
  }

  /** Durations (ms) of the long tasks seen since `observe()` (busy main thread ≥ 50 ms). */
  @step()
  async longTasks(): Promise<number[]> {
    const tasks = await this.page.evaluate(() => (window as PerfWindow).__perf?.longTasks);
    if (tasks === undefined) throw new Error('PerfProbe: observe() was not called before the navigation');
    return tasks.map(Math.round);
  }

  /** Applies a CDP throttling profile to this page (Chromium only); lasts until the page closes. */
  @step()
  async throttle(profile: ThrottleProfile): Promise<void> {
    this.cdp ??= await this.page.context().newCDPSession(this.page);
    if ('cpuRate' in profile) {
      await this.cdp.send('Emulation.setCPUThrottlingRate', { rate: profile.cpuRate });
      return;
    }
    await this.cdp.send('Network.enable');
    await this.cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: profile.latencyMs,
      downloadThroughput: (profile.downloadKbps * 1000) / 8,
      uploadThroughput: (profile.uploadKbps * 1000) / 8,
    });
  }

  /** Wall-clock duration (ms) of an action, e.g. an in-app journey made of Page Object steps. */
  @step((label: string) => `measure ${label}`)
  async measure(label: string, action: () => Promise<unknown>): Promise<number> {
    void label;
    const start = performance.now();
    await action();
    return Math.round(performance.now() - start);
  }
}
