// v3 P2-02: API load on JSONPlaceholder `GET /users`, ported from qa-cypress-portfolio.
// Run: `npm run perf:load` (CI: `bash scripts/run-k6.sh`, which turns a breached threshold into a warning).
import http from 'k6/http';
import { check, sleep } from 'k6';

const API_URL = __ENV.API_URL || 'https://jsonplaceholder.typicode.com';

export const options = {
  // Ramp up to 5 virtual users, hold for 10 s, ramp down.
  stages: [
    { duration: '5s', target: 5 },
    { duration: '10s', target: 5 },
    { duration: '5s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'], // fewer than 1% failed requests
    http_req_duration: ['p(95)<500'], // 95% of requests under 500 ms
  },
};

export default function () {
  const response = http.get(`${API_URL}/users`);

  check(response, {
    'status is 200': (r) => r.status === 200,
    'response has users array': (r) => {
      try {
        return Array.isArray(r.json()) && r.json().length > 0;
      } catch {
        return false; // not JSON (e.g. connection refused): the check fails instead of throwing
      }
    },
  });

  sleep(1); // pacing between iterations of one virtual user
}

const ms = (value) => (value === undefined ? 'n/a' : `${Math.round(value)} ms`);

/** Markdown table for the terminal and the GitHub step summary, plus the JSON the CI wrapper reads. */
export function handleSummary(data) {
  const duration = data.metrics.http_req_duration?.values ?? {};
  const failed = data.metrics.http_req_failed?.values?.rate ?? 0;
  const checks = data.metrics.checks?.values ?? { passes: 0, fails: 0 };
  const thresholdRows = Object.entries(data.metrics)
    .flatMap(([metric, m]) => Object.entries(m.thresholds ?? {}).map(([rule, t]) => `| \`${metric}\` | \`${rule}\` | ${t.ok ? '✅ met' : '⚠️ breached'} |`))
    .join('\n');
  const markdown = [
    '## k6 load · GET /users',
    '',
    '| p50 | p95 | max | failed requests | checks passed |',
    '|---|---|---|---|---|',
    `| ${ms(duration.med)} | ${ms(duration['p(95)'])} | ${ms(duration.max)} | ${(failed * 100).toFixed(2)}% | ${checks.passes}/${checks.passes + checks.fails} |`,
    '',
    '| Metric | Threshold | Result |',
    '|---|---|---|',
    thresholdRows,
    '',
  ].join('\n');
  const outputs = {
    stdout: markdown,
    'reports/k6/summary.json': JSON.stringify({ checksPassed: checks.passes, checksFailed: checks.fails }),
  };
  if (__ENV.GITHUB_STEP_SUMMARY) outputs[__ENV.GITHUB_STEP_SUMMARY] = markdown;
  return outputs;
}
