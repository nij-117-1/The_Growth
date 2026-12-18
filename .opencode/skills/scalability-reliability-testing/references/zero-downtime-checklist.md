# Zero-downtime readiness checklist

Rate each item: **Ready**, **Partial**, **Missing**, or **N/A**, with evidence (file, config, test result). "Zero downtime" here means meeting a written availability target during failures and releases, not an absolute guarantee.

Contents: 1 Targets, 2 Redundancy, 3 Health and shutdown, 4 Deployment strategy, 5 Database migrations, 6 Rollback, 7 Config and secrets, 8 Data protection, 9 Observability and alerting, 10 Operations, 11 Tests that prove it

## 1. Targets
- [ ] Written availability SLO, latency SLOs, error budget, RTO and RPO.
- [ ] Agreed policy when the error budget is spent (slow releases, fix reliability first).
- [ ] Dependencies listed with their own SLAs; the app's target is not higher than what its critical dependencies allow, unless it degrades gracefully without them.

## 2. Redundancy (no single point of failure)
- [ ] At least two app instances, in separate failure domains (zones or hosts).
- [ ] Load balancer or ingress is itself redundant (managed or paired).
- [ ] Database with automatic failover (replica or managed multi-zone), tested.
- [ ] Cache, queue, and object storage are redundant or can be lost without outage (the app degrades).
- [ ] No data stored only on one instance's disk.
- [ ] DNS and certificates managed with automatic renewal and expiry alerts.
- [ ] Single points listed explicitly if they remain, with the accepted risk.

## 3. Health checks and graceful shutdown
- [ ] Readiness endpoint that checks the app can really serve (and does not fail the whole fleet because one optional dependency is down).
- [ ] Liveness endpoint that is cheap and only reports a stuck process.
- [ ] Start-up probe or warm-up for slow-starting instances.
- [ ] Graceful shutdown: on `SIGTERM` the instance stops accepting new requests, finishes in-flight ones, closes connections, and exits within the platform's grace period. Load balancer deregistration delay is longer than the app's drain time.
- [ ] Long-lived connections (streams, websockets) are drained or told to reconnect with jitter.
- [ ] Background workers stop taking jobs on shutdown and hand back unfinished jobs.

## 4. Deployment strategy
- [ ] Rolling, blue-green, or canary releases, never "stop everything then start".
- [ ] Surge capacity during a rolling update so capacity does not drop (max unavailable 0 or very low).
- [ ] Smoke test of the new version before it takes traffic.
- [ ] For canary: traffic shifted in steps with automatic abort on SLO breach (error rate, latency).
- [ ] Immutable artifacts: the same built image goes from staging to production.
- [ ] Release can happen during working hours by anyone on the team, without a special procedure.
- [ ] Feature flags separate deploying code from turning on a feature, so risky features can be disabled without a deploy.
- [ ] Old and new versions can run **at the same time** (API and message compatibility), since that happens during every rolling release.

## 5. Database migrations (expand and contract)
- [ ] Migrations are backward compatible with the currently running version.
- [ ] Use the **expand, migrate, contract** pattern: (1) add new columns or tables (nullable or with defaults), (2) deploy code that writes both and reads the new, (3) backfill in batches, (4) switch reads, (5) later remove the old structure in a separate release.
- [ ] No long locks: avoid table rewrites and blocking index builds on big tables (use concurrent index creation and online schema change tools); set lock timeouts.
- [ ] Backfills run in small batches with throttling, outside the deploy.
- [ ] Renames and type changes are done as add, copy, switch, drop.
- [ ] Migrations rehearsed on a production-sized copy under load and timed.
- [ ] Migrations run once per release (not by every instance at start-up).
- [ ] Each migration has a tested rollback or a forward-fix plan.

## 6. Rollback
- [ ] Previous version can be redeployed in minutes by one command or click.
- [ ] Rollback was practiced, including with a migration in between.
- [ ] Data written by the new version is readable by the old one.
- [ ] Decision rule for when to roll back vs roll forward is written down.

## 7. Configuration and secrets
- [ ] Configuration comes from the environment or a config service, not baked into the image.
- [ ] Secrets in a secret manager, with rotation that does not need downtime.
- [ ] Configuration changes are versioned, reviewed, and rolled out like code.
- [ ] Missing or invalid config makes the instance fail fast at start-up (so it never takes traffic).

## 8. Data protection
- [ ] Automated backups, with point-in-time recovery where the database supports it.
- [ ] **Restore tested** on a schedule and timed against the RTO; backups never restored are not backups.
- [ ] Backups stored in a separate failure domain and protected from deletion.
- [ ] Data corruption and accidental deletion scenarios have a recovery plan.

## 9. Observability and alerting
- [ ] Metrics for request rate, errors, duration, and saturation (CPU, memory, connections, queue depth, disk).
- [ ] Structured logs with request IDs, centrally stored, without secrets or personal data.
- [ ] Distributed traces for the slowest or most important journeys.
- [ ] Synthetic checks from outside the network for key journeys (login, main action).
- [ ] Alerts on symptoms users feel (error rate, latency, failed checks) and on burn rate of the error budget, not only on CPU.
- [ ] Alerts route to an on-call person with a runbook link; alert noise reviewed regularly.
- [ ] Status page and a communication template for incidents.

## 10. Operations
- [ ] Runbooks for the likely failures (database failover, queue backlog, bad deploy, dependency outage, certificate expiry).
- [ ] Incident process with roles, severity levels, and blameless post-incident reviews that produce tracked fixes.
- [ ] Capacity review on a schedule (monthly or before big events) comparing growth to the measured limit.
- [ ] Dependency and OS patching done without downtime (rolling replacement).
- [ ] Rate limiting and abuse protection in front of expensive endpoints.
- [ ] Cost alerts and caps, so a traffic spike or runaway job does not cause a surprise bill or a forced shutdown.

## 11. Tests that prove it
Do these on staging under steady load and record the result:
- [ ] Deploy a new version under load: no failed requests beyond the budget.
- [ ] Roll back under load.
- [ ] Kill one app instance: traffic continues, recovery time recorded.
- [ ] Kill a whole zone or half the instances (if the topology allows).
- [ ] Restart or fail over the database: measure the impact and recovery time.
- [ ] Make a dependency slow or unavailable (cache, queue, model provider, email): the app degrades and recovers as designed.
- [ ] Run a migration (expand step) under load.
- [ ] Restore from backup into a clean environment and verify the data.
- [ ] Spike traffic: autoscaling reacts in time.
- [ ] Alerts actually fire for each of the above, and the on-call person can follow the runbook.
