#!/usr/bin/env bash
# v3 P2-02: runs the k6 load test for CI. A breached threshold (k6 exit 99) on a run whose checks
# passed is a warning, not a red job (operator decision 2026-12-21: JSONPlaceholder is a third-party
# service). Anything else stays red: a broken install, a script error, or a target that never
# answered (exit 99 with zero passed checks).
set -u
mkdir -p reports/k6
rm -f reports/k6/summary.json

k6 run performance/user_api_load.js
code=$?

if [ "$code" -eq 99 ]; then
  passed=$(node -e "try{console.log(require('./reports/k6/summary.json').checksPassed)}catch{console.log(0)}")
  if [ "$passed" -gt 0 ]; then
    echo "::warning title=k6 thresholds::GET /users breached a load threshold (see the step summary)"
    exit 0
  fi
  echo "::error title=k6 load::no check passed: the target did not answer"
fi
exit "$code"
