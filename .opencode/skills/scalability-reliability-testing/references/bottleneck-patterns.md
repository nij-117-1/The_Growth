# Bottleneck patterns to look for in code and metrics

Contents: 1 State that blocks scaling out, 2 Database, 3 Application runtime, 4 Caching, 5 Background work and queues, 6 External calls and resilience, 7 AI and streaming workloads, 8 Files and uploads, 9 Real-time and connections, 10 Infrastructure

## 1. State that blocks scaling out
If any of these exist, a second copy of the app will misbehave. List each and plan its move.
- Sessions or auth state held in process memory.
- Files written to local disk (uploads, generated files, SQLite database files, caches, user data directories). Move to object storage or a shared database; an embedded database file is a single-writer, single-node store.
- In-memory caches, rate limiters, locks, or counters that must be shared across instances (use Redis or the database).
- In-process schedulers or cron jobs that would run once per instance (use a single scheduler, a leader lock, or a job queue).
- WebSocket or streaming connections that need sticky routing or a pub/sub backplane to reach the right instance.
- Singleton assumptions: "only one instance writes this file".

## 2. Database
- **N+1 queries:** a query per item in a loop; fix with joins, batching, or eager loading.
- **Missing indexes** on filter, join, and sort columns; check query plans for full table scans.
- **Unbounded queries:** no pagination or limit; large `SELECT *`; counting large tables on every request.
- **Connection management:** no pool, pool too small or too large (more than the database can handle across all instances), connections not released, long transactions holding locks.
- **Write contention:** hot rows (counters), large transactions, locking reads; use batching, queues, or atomic updates.
- **Heavy work in the database on the request path:** reports, aggregations, full-text search; move to precomputed tables, a cache, or a search index.
- **Single database with no replica or backup test:** a single point of failure.
- **Embedded or single-file databases (for example SQLite/libSQL files)** are fine for one node but limit horizontal scaling and failover; plan a client-server database when running several instances.

## 3. Application runtime
- Blocking or CPU-heavy work in a single-threaded event loop (JSON on huge payloads, synchronous file or crypto calls, big regexes) stalls all requests; offload to workers.
- Memory growth: unbounded caches, large objects held per request, listeners not removed, data retained in module-level variables.
- Slow startup, which makes autoscaling and deploys slow; heavy initialization on first request.
- Missing timeouts on every outbound call; default "wait forever" settings.
- Synchronous server rendering of expensive pages on every request instead of caching or incremental regeneration.
- Excessive logging or serialization in the hot path.

## 4. Caching
- Cache read-heavy, rarely changing data (settings, catalogs, public pages) with a TTL and a clear invalidation rule.
- Use a CDN for static assets and cacheable pages; set correct cache headers.
- Beware cache stampede (many requests rebuild an expired entry at once): use request coalescing, jittered TTLs, or stale-while-revalidate.
- Never cache per-user data under a shared key.

## 5. Background work and queues
- Move slow or retryable work (emails, report generation, imports, AI processing, webhooks) off the request path to a queue with workers.
- Make jobs **idempotent** (safe to run twice) and set retries with backoff and a dead-letter queue.
- Bound queue growth; alert on queue depth and age; apply backpressure when full.
- Scale workers separately from web instances.

## 6. External calls and resilience
- Timeouts on every call, shorter than the caller's own timeout.
- Retries only for idempotent calls, with exponential backoff and jitter, and a retry budget, because naive retries multiply load during an outage.
- Circuit breakers to stop calling a failing dependency, and fallbacks or cached responses when possible.
- Bulkheads: separate pools or concurrency limits per dependency so one slow service cannot use all threads or connections.
- Rate limiting on your own API, per user and per IP, and load shedding (return 429 or 503 early) before the system collapses.
- Respect third-party rate limits; queue and smooth calls to them.

## 7. AI and streaming workloads
- Model calls are slow (seconds) and costly: hold few resources while waiting, and cap concurrency per user and globally.
- Streaming responses hold a connection open for the full generation; check proxy and platform connection and idle-timeout limits.
- Provide queueing or a clear "busy" message when the provider returns 429 or is slow; use provider fallbacks only if their data terms are acceptable.
- Cache or deduplicate identical expensive requests where correct; set max input and output tokens and tool-loop limits.
- Per-user token and cost budgets protect both the bill and availability.
- Embedding and indexing jobs belong in background workers.
- Agent memory and vector stores: check size growth, query latency at volume, and per-tenant filtering costs.

## 8. Files and uploads
- Upload size limits and streaming to storage, not buffering whole files in memory.
- Object storage with signed URLs so large downloads bypass the app servers.
- Image and document processing in workers with limits.

## 9. Real-time and connections
- Count the maximum concurrent connections each layer allows (proxy, load balancer, runtime, OS file descriptors) and test it.
- Use a pub/sub backplane for messages across instances.
- Set idle timeouts and heartbeats; handle reconnect storms with jittered backoff on the client.

## 10. Infrastructure
- At least two instances of every tier, across at least two availability zones, behind a load balancer with health checks.
- Autoscaling on a meaningful metric, with a sensible minimum, a maximum that matches downstream capacity (database connections!), and a cool-down that avoids flapping.
- Resource requests and limits set so one instance cannot starve others; instances sized from measured per-instance capacity.
- A readiness probe (can serve traffic) separate from liveness (is alive); slow-starting apps need a start-up probe.
- Observability: request rate, errors, duration (RED), saturation of key resources, and traces for the slowest paths.
