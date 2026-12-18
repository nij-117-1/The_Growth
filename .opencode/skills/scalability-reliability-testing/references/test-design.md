# Test design: k6 patterns and thresholds

Contents: 1 Installing and running, 2 Open vs closed model, 3 Example: load test with thresholds, 4 Staged stress and spike, 5 Soak, 6 Authenticated users, 7 Streaming and AI endpoints, 8 Database-focused testing, 9 CI usage, 10 Reading results

## 1. Installing and running
- k6 is a single binary (`k6 run script.js`). Check it is installed before assuming it. If not, ask before installing software.
- Run the load generator on a separate machine from the app. Check its own CPU stays below about 70%, or the numbers are wrong.
- Use `--summary-export=results.json` and, if a metrics backend exists, stream metrics to it to line up client results with server dashboards.

## 2. Open vs closed model
- **Closed (virtual users):** N users loop; if the server slows, request rate falls, which can hide a problem.
- **Open (arrival rate):** a fixed number of new requests per second regardless of response time; the right choice to answer "can we handle 200 requests per second?". In k6 use the `constant-arrival-rate` or `ramping-arrival-rate` executors and set `preAllocatedVUs` and `maxVUs` high enough.

## 3. Example: load test with thresholds
```javascript
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  scenarios: {
    browse: {
      executor: 'ramping-arrival-rate',
      startRate: 5, timeUnit: '1s',
      preAllocatedVUs: 50, maxVUs: 500,
      stages: [
        { target: 50, duration: '2m' },   // ramp up
        { target: 50, duration: '15m' },  // hold at target
        { target: 0,  duration: '1m' },   // ramp down
      ],
    },
  },
  thresholds: {
    http_req_failed:   ['rate<0.005'],              // under 0.5% errors
    http_req_duration: ['p(95)<300', 'p(99)<800'],  // ms, from the SLO
    'http_req_duration{journey:search}': ['p(95)<500'],
  },
};

export default function () {
  const res = http.get(`${__ENV.BASE_URL}/api/items`, { tags: { journey: 'search' } });
  check(res, { 'status is 200': (r) => r.status === 200 });
  sleep(Math.random() * 3 + 1); // think time
}
```
Run: `BASE_URL=https://staging.example k6 run script.js`. Take the target numbers from the SLOs, not from the example.

## 4. Staged stress and spike
- **Stress:** repeat the hold stage at 100%, 150%, 200%, 300% of target, 5 to 10 minutes each, noting where thresholds first fail. Add `abortOnFail: true` with `delayAbortEval` on key thresholds so the test stops itself.
- **Spike:** a stage that jumps from 10% to 400% of normal in 10 to 30 seconds, holds for a few minutes, and returns. Watch autoscaling lag, queue growth, and the time to return to baseline latency.
- **Breakpoint:** a long slow ramp with `abortOnFail` on the latency threshold; the rate at which it aborts is the capacity.

## 5. Soak
Run at 50 to 70% of target for 4 to 24 hours. Chart memory, open connections and file descriptors, thread or goroutine counts, disk, queue depth, and p95 latency over time. Any steady upward line is a leak. Also watch log volume and scheduled jobs (backups, cleanups) overlapping with peak traffic.

## 6. Authenticated users
- Create many distinct test users in advance (a CSV or `SharedArray`), log each in during `setup()` or the first iteration, and reuse tokens; do not log in on every request unless login is the thing being tested.
- Mix roles and tenants to catch cross-tenant hot spots.
- Test login separately; password hashing is deliberately slow and often the first CPU bottleneck.

## 7. Streaming and AI endpoints
- For server-sent events or streaming responses, measure time to first byte and total stream duration, not only total request time. Long-lived connections consume connection slots, memory, and file descriptors, so check connection limits on the proxy, runtime, and load balancer.
- Use a **stub model** with fixed latency and token output for load tests so you measure the app. Test model-provider limits separately with a small, capped, deliberate test using the provider's guidance.
- Test what the app does when the model is slow, rate limited (429), or down: queueing, timeouts, retries with backoff, and user-visible messages.
- Check per-user and global concurrency caps and cost limits.

## 8. Database-focused testing
- Seed production-like volume and skew (a few very large tenants, many small ones).
- Capture slow queries (slow query log, `pg_stat_statements`, or the engine's equivalent) during the test and review plans with `EXPLAIN`.
- Watch connection pool saturation, lock waits, replication lag, and cache hit ratio.
- Test migrations on a production-sized copy while under load (see the zero-downtime checklist).
- Run a short smoke test in CI on pull requests that change queries or migrations.

## 9. CI usage
- On each pull request: a short smoke test (a few users, a few minutes) against a preview or staging deploy to catch big regressions.
- Nightly or before release: the full load test with thresholds; fail the pipeline if thresholds break.
- After each deploy: a smoke test as a post-deploy check.
- Store results over time to spot slow drift.

## 10. Reading results
- Use percentiles, not averages. A fine average can hide a bad p99.
- Check error types: 5xx (server), 429 (limits), timeouts, connection resets, and client-side errors from the load generator.
- Compare client latency with server latency; a large gap points to queuing in the load balancer or network.
- A flat throughput with rising latency means a saturated resource: find which one.
- Repeat a test to check variance before trusting a small difference.
