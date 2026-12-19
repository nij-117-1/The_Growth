# Architecture design

Use this after the Vision brief and Feature map are agreed. The goal is a design the user understands and can build: enough structure to start, no more than the app needs.

## Design in this order
1. **Components and boundaries.** What are the main parts (screens or client, API or server logic, data store, background work, external services) and what is each responsible for?
2. **Data.** The main things the app stores (entities), how they relate, who owns each, and what is sensitive. Include how data changes over time (history, deletion, export).
3. **Key flows.** Trace the two or three flows that matter most from user action to stored result and back. For each, ask what happens when a step fails or is slow.
4. **Integrations.** Each third-party service, what it is used for, its limits and cost, and what the app does when it is down.
5. **Technology choices.** Only after the above, so the shape drives the tools rather than the other way round. Reuse the existing stack and patterns in a repo unless there is a reason not to.
6. **Cross-cutting concerns.** Security, privacy, performance, reliability, cost, accessibility, observability, maintainability (checklist below).
7. **Risks and unknowns.** What might not work. Each becomes a "prove it" step in the plan.

## For each feature, ask "how can this be done?"
- Where does the data live, and who may see or change it?
- Is there a ready-made option (library, managed service, platform feature) before building it ourselves?
- What is the simplest version that delivers the user's goal?
- What happens on failure, on slow networks, with no data yet, and with a lot of data?
- What does it cost to run, in money and in complexity?
- What would make us change this choice later, and how hard is that change?

## Present decisions as options
For each real decision, give the user a short comparison and a recommendation.

```
Decision: How do users sign in?
| Option | Good | Cost / risk | Fits when |
|---|---|---|---|
| Managed auth service | Fast, secure defaults, MFA | Vendor dependency, monthly cost at scale | Public app, small team |
| Library in our own app | Full control, no vendor | We own security and upkeep | Existing user table, strict control |
| Single shared password | Trivial | Not real security, no per-user data | Private tool for one person |
Recommendation: <option> because <reason tied to the vision>.
Revisit if: <trigger>.
```

Once chosen, keep a one-paragraph decision record:
```
ADR-<n>: <title>
Decided: <what>   Because: <why>   Instead of: <options rejected>
Accepted trade-off: <what it costs>   Revisit if: <trigger>
```

## Right-size it
Choose the simplest design that meets the stated need, and name the signal that would justify the next level. A quick guide (examples, not mandates):

| Need | Start with | Move up when |
|---|---|---|
| Overall structure | One deployable app with clear internal modules | Separate teams or very different scaling needs make independent deployment worth the overhead |
| Sign-in | Managed auth or a well-maintained library | Enterprise single sign-on is required |
| Database | One relational database | Measured load, or a data shape it handles badly (search, time series, graph) |
| Search | Database filtering or full-text search | Relevance, typo tolerance, or volume outgrow it |
| Slow work (email, reports, AI calls) | Do it in the request if it is quick | A request takes more than a few seconds, or retries are needed: use a job queue |
| Live updates | Refresh or polling | Users need instant updates: server-sent events or WebSockets |
| Files | Object storage with signed access | Large media: add a CDN and processing pipeline |
| Hosting | A managed platform or a container on one host | Zero-downtime and scaling needs justify an orchestrator |

Fast-moving choices (framework versions, service limits, pricing, model names) should be verified by web search before they are written into the plan.

## Cross-cutting checklist
Raise only the items that apply, and turn each into a decision or a plan step.
- **Security:** who can do what (roles and permissions), input validation, secrets handling, rate limiting, safe file uploads. See `security-code-review`.
- **Privacy and compliance:** what personal data is stored, why, for how long, how a user exports or deletes it, consent for cookies or analytics, what is sent to third parties. See `eu-compliance-review`.
- **Performance:** what must feel instant, and the expected data volume. Do not optimize before there is a number.
- **Reliability:** what the user sees when a dependency fails; backups and restore; safe database changes.
- **Cost:** hosting, paid APIs, and model usage, with a cap or alert.
- **Accessibility and devices:** keyboard use, contrast, labels, phone and desktop layouts. See `ui-ux-design-review` and `mobile-responsive-audit`.
- **Observability:** logs, errors, and a way to know the app is healthy.
- **Maintainability:** conventions, tests for the risky parts, and docs a newcomer can follow.

## AI features checklist
If the app uses a language model or agents:
- What exactly is the model's job, and what is plain code's job? Use code for anything deterministic.
- Which model and provider, and what is the fallback if it is slow, wrong, or unavailable?
- What data is sent to the model, and is the user told? Does the provider keep or train on it?
- Output shape: use structured output or tool calls when the app depends on the result.
- Memory and context: what is remembered, for how long, and who can clear it.
- Cost and latency per request, a spending cap, and streaming for long answers.
- How quality is judged: a small set of example cases to re-run after changes.
- Where a human reviews or can undo what the AI did.
See `mastra-agents`, `llm-form-structured-output`, and `dspy-modules` for building these.

## Diagrams
Draw what the user needs to see, and no more.
- **Context and containers:** the app, its users, and the main parts and services around it.
- **One sequence diagram** for the most important flow.
- **Entity sketch** for the data model.

Mermaid example (renders in most Markdown viewers):
```mermaid
flowchart LR
  user([Customer]) --> web[Web app]
  web --> api[API and business logic]
  api --> db[(Database)]
  api --> pay[Payment provider]
  api --> mail[Email service]
```
Use ASCII if Mermaid will not render where the plan is read.

## Hand off to deeper skills
- Heavy scale, multi-region, event-driven, or strict resilience goals: `system-architecture-design`.
- Many existing systems, buy-versus-build, or legacy migration: `enterprise-solution-design`.
- Documenting a module or mapping where changes belong: `codebase-documentation`.
