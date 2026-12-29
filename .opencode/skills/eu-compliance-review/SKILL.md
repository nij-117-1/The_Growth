---
name: eu-compliance-review
description: Evaluate and improve a web application or AI feature for EU compliance - GDPR, ePrivacy cookie and storage rules, EU AI Act transparency (Art. 50) and risk class, and EAA / EN 301 549 accessibility (WCAG 2.2 AA). Use whenever the user asks "is this GDPR-compliant", "do we need a cookie banner", "what personal data do we store", or wants a privacy, consent, retention, data-export/erasure, logging, analytics, or AI-transparency review of a page, form, API, or feature, including LLM, RAG, voice, and AI-agent features, even if they never say "compliance".
---

# EU GDPR & AI Compliance Evaluation

Technical compliance evaluation for engineers. Produces evidence and fixes, not legal advice. Flag every legal judgement for the DPO or counsel.

> Golden rule: collect less, store less, expose less, retain less.

## Choose what to validate (do this first)
| Choice | Guide to read | Sections |
|---|---|---|
| GDPR: data, rights, retention, security, third parties | `references/gdpr.md` | B to H |
| Cookies and consent | `references/eprivacy.md` | A |
| AI Act and AI data handling | `references/ai-act.md` | I |
| Accessibility | `references/accessibility.md` | J |
| Other EU rules: NIS2, Data Act, Cyber Resilience Act, DSA, consumer law | `references/other-eu-regulations.md` | |
| ISO or SOC 2 readiness (not an EU law) | `references/iso-and-certifications.md` | |

- If the request names what to check ("do we need a cookie banner?"), use that and do not ask.
- Otherwise ask one question and let the user pick several, including "Everything" and "Not sure". Use a question tool if there is one.
- For "Not sure", work through the applicability triage and recommend the areas, with a reason for each.
- If you cannot ask, check GDPR, cookies, AI, and accessibility as far as they apply, and say so.
- Read only the chosen guides. Each says when it applies, what to check, how to test, and what counts as a pass.
- If you notice a likely Critical issue outside the chosen areas, report it briefly anyway.
- For two or more areas on a large codebase, you may give each to a separate subagent. Give it the guide, the shared inventory, and the guardrails, then merge the results and remove duplicates.

## Scope
Detect the project's stack first (look at `package.json`, `pyproject.toml`, `go.mod`, `pom.xml`, `Dockerfile`, `docker-compose.yml`, framework folders) and review whichever of these exist:
- Front end (web pages, SPA, or mobile web view): consent, cookies and browser storage, trackers, privacy notice, forms, accessibility.
- Back end, APIs, server actions, and logs: personal data handling, access control, retention.
- AI features: data sent to models, model outputs, retrieval stores, human oversight.
- Deployment artifacts (containers, compose files, env templates, CI): secrets, defaults, outbound calls.
- Out of scope: legal contracts and policy wording (flag for counsel). Native mobile code (report only).

Find where personal data lives by reading the data model, migrations, and storage code rather than assuming: accounts and identity, user-generated content, activity or progress records, uploads, and audio or video. Voice recordings, biometric-like data, and anything about health or emotions need extra care: check whether they count as special-category data (Art. 9) or biometric data, and flag for counsel.

## Time-sensitive facts: verify before reporting
Rules and dates in this area change. Before stating any date or status, check the official source (EUR-Lex, the Commission's AI Act pages, ETSI) and state the date you checked. As of the last review of this skill (December 2026), secondary sources report:
- **AI Act Art. 50 (transparency)** applies from 2 August 2026, with a grace period for some systems placed on the market before that date. The Commission reports that the AI Act "Digital Omnibus" amendments took effect on 27 July 2026 and moved the high-risk obligations to 2 December 2027 (Annex III) and 2 August 2028 (Annex I products), without changing Art. 50. The instrument's exact number and citation were not verified here, so look it up on EUR-Lex before citing it.
- **EN 301 549 V4.1.1** was published in September 2026 and aligns web clauses with WCAG 2.2. Presumption of conformity starts once it is cited in the Official Journal; check whether that has happened.
If you cannot confirm, say "not verified" rather than repeating these.

## Applicability triage
Ask only what the chosen areas need. Which rules apply depends on who runs the product and who uses it. Infer from the repo and README where you can; ask the user only for what you cannot infer, in one short batch:
1. Who are the users: private individuals, employees of customer companies, minors?
2. Is it offered to customers as a hosted service (SaaS), shipped as software, or used internally only?
3. Where is it hosted, and where are the users (EU, UK, US, elsewhere)?
4. Company size and sector (NIS2 depends on this).
5. Can users publish content that other people see?
6. Does any feature touch health, finance, education, or employment decisions?
7. Do customers or tenders ask for a certification (ISO 27001, 27701, 42001, SOC 2)?

### Project profile and what it implies
Look first for an existing profile in the repo (for example `docs/compliance-profile.md`, `COMPLIANCE.md`, or the README). If none exists, use the answers above and offer to save them to one so the next review starts from them. Record each answer, or "assumed" with the reason.

Then map the answers to consequences (confirm each in the report, do not just assume):

| If the answer is | Consequence |
|---|---|
| Hosted SaaS for business customers | The company is usually a **processor** for the customer's data: DPA template, subprocessor list, customer audit support, breach notice to customers. It is controller for its own account and billing data. |
| Software shipped or self-hosted by customers | The customer is the controller. The vendor is not a processor unless it gets access, but any telemetry, update check, or license ping leaving the install is the vendor's own processing. Check secure defaults, no default credentials, documented outbound calls, an update path, and a security changelog. The Cyber Resilience Act likely applies to the shipped software. |
| Consumers (B2C) | Consumer law applies (clear pricing, easy cancellation, no dark patterns). Check whether minors can sign up (Art. 8). |
| Offered as a hosted data service | The Data Act applies (export and switching support). |
| Users publish content other people can see | The Digital Services Act may apply. |
| Medium or larger company in a listed sector or in cloud and managed services | NIS2 may apply. Unknown until size and sector are known. |
| B2B customers or tenders | Expect requests for ISO 27001 (and 27701, 42001 if AI-heavy). Offer a readiness mapping when asked. |
| Software, including AI, supplied to the EU market | The Product Liability Directive applies. |

Then:
- When `references/other-eu-regulations.md` is chosen, report each regime as Applies, Likely not, or Unknown. Its sector-rules check and transfer status are also worth reading for GDPR and AI reviews.
- If answer 7 is yes and ISO or SOC 2 was not chosen, offer it. It gives readiness mapping, not certification.
- If another regime such as HIPAA, CCPA/CPRA, or UK GDPR may apply, say so, mark it out of scope for this skill, and recommend counsel.

## Discover third parties and data flows
Build the inventory (section H) from the code, not from memory. Search for:
- **External hosts:** URLs and domains in source, config, CSP headers, and HTML (`https?://`), including CDNs, fonts, embeds and iframes, analytics, error tracking, and maps.
- **Dependencies:** read the dependency manifest for AI SDKs and providers, analytics, session replay, error reporting, payment, email and SMS, search, and storage clients.
- **AI and model calls:** every place a prompt is built or a model API is called. Note what context is included, the provider and region, and whether prompts or outputs are stored, logged, or traced.
- **Tools that send user input out:** web search, translation, speech-to-text, OCR, link previews, diagram or document editors.
- **Observability:** logging, tracing, and telemetry exporters. Check whether they capture full prompts, request bodies, or identifiers, and where they send them.
- **Stores:** databases, caches, file or object storage, vector indexes, agent or chat memory, and backups. For each: what personal data, retention, how erasure and export reach it.
- **Browser storage:** every `localStorage`, `sessionStorage`, IndexedDB, and cookie key. Classify each as strictly necessary or not.
- **Audio, video, and uploads:** where files go, whether they are stored, and whether anything is inferred about the person.
- **Deployment files:** secrets, default credentials, open ports, and any outbound calls made on start-up.

For each external party record: purpose, data sent, region, DPA or transfer mechanism (adequacy, DPF, or SCCs), retention, whether it can be self-hosted, and whether it is disclosed in the privacy notice. Common findings: a public CDN leaks the user's IP and adds supply-chain risk (self-host or add Subresource Integrity); a third-party embed may receive user content; a US AI provider needs a transfer basis, a no-training setting, and a retention check.

## Workflow

1. **Inventory**: list every personal-data flow (forms, cookies, localStorage and sessionStorage, third-party scripts and fonts, API calls, logs, AI calls, file uploads, voice). Record purpose, legal basis, recipients, region, and retention for each in RoPA format. In code, search for `localStorage`, `sessionStorage`, `document.cookie`, `cookies()`, `fetch(` to external hosts, `console.log`, and the AI client calls.
2. **Evaluate** each chosen area with its guide and score each check: Pass / Partial / Fail / Not checked / Not applicable. Cite the article or criterion.
3. **Test** as each guide says, on the running app, with test accounts and synthetic data.
4. **Report** findings ordered by severity (Critical, High, Medium, Low) with file paths, the legal basis, and a concrete fix.
5. **Implement** only approved fixes. Keep behaviour unchanged unless asked.
6. **Verify**: run the project's own lint, type-check, test, and build commands (see its manifest scripts), then re-run the checks.

If a dev server or browser is not available, say the findings are from code review only.

## Report structure

```
# EU compliance review: <feature or page>

## Summary
<2 to 3 sentences: what was reviewed, the biggest risks, overall posture>

## Coverage
| Area | Checked / Not checked | How (run or code only) | Pass / Partial / Fail / Not checked counts |

## What I checked and how
<browser run or code review only; date; sources checked for time-sensitive rules>

## Applicability
| Regime | Applies / Likely not / Unknown | Why |
(GDPR, ePrivacy, AI Act, EAA, plus any from references/other-eu-regulations.md; ISO readiness only if requested)

## Personal-data inventory
| Data | Where collected | Purpose | Legal basis | Recipient / region | Retention |

## Findings
<the scoring table below, ordered by severity>

## Quick fixes
## Needs DPO or counsel
## Not verified
```

## Scoring output

| # | Area | Status | Severity | Article / standard | Evidence (file or test) | Fix |
|---|------|--------|----------|--------------------|-------------------------|-----|

Severity guide:
- **Critical**: personal data collected or transferred without consent or basis; non-essential trackers before consent; secrets exposed.
- **High**: missing reject option; missing erasure path; no DPA for a processor; AI sends unredacted personal data to a provider without a basis.
- **Medium**: retention undocumented; weak headers; incomplete notice.
- **Low**: wording, minor accessibility gaps, cosmetic consent issues.

## Guardrails
- Never state a site is "GDPR compliant". Report the evidence found and the gaps.
- Never store or repeat real personal data from the site in the report. Redact it.
- Do not change legal documents or notices without counsel review. Draft text only.
- Re-check AI Act dates and EN 301 549 status before reporting, as they change. Treat blog posts as leads and confirm against official sources.
- Do not paste real user data, secrets, or tokens found in code or logs into the report or into web searches. Describe them generically ("an API key in a client file").
- Do not copy the app's name or private details into web search queries; search the rule, not the project.

## Output format
Use the report structure above: summary, coverage, method, applicability, inventory, findings in the scoring table, quick fixes, items for counsel, and what was not verified. Keep it factual and evidence-based.

## Related skills
- `security-code-review` and `pentest-self-assessment` for deeper technical security testing behind sections F and G, only if the user asks for a penetration test in the second case
- `ui-ux-design-review` and `mobile-responsive-audit` for consent banner design, accessibility, and phone behavior
- `nextjs-development`, `react-native`, and `mastra-agents` for stack-specific fixes (server-only env vars, secure storage, AI data flows)
- `llm-form-structured-output` when personal data goes from forms to a model; `enterprise-solution-design` for governance and DPA structure
