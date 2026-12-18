---
name: eu-compliance-review
description: Evaluate and improve a web application or AI feature for EU compliance - GDPR, ePrivacy cookie and storage rules, EU AI Act transparency (Art. 50) and risk class, and EAA / EN 301 549 accessibility (WCAG 2.2 AA). Use whenever the user asks "is this GDPR-compliant", "do we need a cookie banner", "what personal data do we store", or wants a privacy, consent, retention, data-export/erasure, logging, analytics, or AI-transparency review of a page, form, API, or feature, including LLM, RAG, voice, and AI-agent features, even if they never say "compliance".
---

# EU GDPR & AI Compliance Evaluation

Technical compliance evaluation for engineers. Produces evidence and fixes, not legal advice. Flag every legal judgement for the DPO or counsel.

> Golden rule: collect less, store less, expose less, retain less.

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
- **AI Act Art. 50 (transparency)** applies from 2 August 2026, with a grace period for some systems placed on the market before that date. The Digital Omnibus changes (Regulation (EU) 2026/1744) delayed the high-risk obligations (reported as 2 December 2027 for Annex III and 2 August 2028 for Annex I products), but not Art. 50.
- **EN 301 549 V4.1.1** was published in September 2026 and aligns web clauses with WCAG 2.2. Presumption of conformity starts once it is cited in the Official Journal; check whether that has happened.
If you cannot confirm, say "not verified" rather than repeating these.

## Applicability triage (do this first)
Which rules apply depends on who runs the product and who uses it. Infer from the repo and README where you can; ask the user only for what you cannot infer, in one short batch:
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
- Always run sections A to J.
- Open `references/other-eu-regulations.md` for NIS2, Data Act, Cyber Resilience Act, Digital Services Act, product liability, consumer law, transfer status, and the sector-rules check. Report each as Applies, Likely not, or Unknown.
- Open `references/iso-and-certifications.md` only when the user asks about ISO or SOC 2, or answer 7 is yes. It gives readiness mapping, not certification.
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
2. **Evaluate** each area below and score it: Pass / Partial / Fail / Not applicable. Cite the article.
3. **Measure** when possible: run the app with an empty browser profile, check cookies and storage before any consent, check network requests on first load, and check keyboard and contrast (see `ui-ux-design-review` and `mobile-responsive-audit` for layout checks).
4. **Report** findings ordered by severity (Critical, High, Medium, Low) with file paths, the legal basis, and a concrete fix.
5. **Implement** only approved fixes. Keep behaviour unchanged unless asked.
6. **Verify**: run the project's own lint, type-check, test, and build commands (see its manifest scripts), then re-run the checks.

If a dev server or browser is not available, say the findings are from code review only.

## A. Cookies, trackers, consent (ePrivacy Art. 5(3), GDPR Art. 4(11), Art. 7)
- No non-essential cookie, localStorage item, pixel, or script runs before consent. Check on first load with an empty profile.
- Consent banner: "Reject all" on the first layer with equal prominence to "Accept all". No pre-ticked boxes. No dark patterns (low-contrast reject, hidden reject, nudging).
- Granular categories (necessary, analytics, marketing). Only necessary cookies are on by default.
- Consent is recorded with timestamp and version, stored separately from profile data.
- Withdrawal is as easy as consent: a persistent "Cookie settings" link in the footer.
- Honour Global Privacy Control (GPC) where required by national law.
- The ePrivacy rule covers any read or write on the device, not only cookies: localStorage, sessionStorage, IndexedDB, fingerprinting. Strictly necessary storage (login session, security, remembering the consent choice itself) is exempt; theme, language, and analytics preferences need a case-by-case look, and analytics generally needs consent unless a national regulator's exemption clearly applies.
- Consent is re-asked at sensible intervals and when purposes change, and a refusal is not re-prompted on every visit.
- Essential cookies are truly necessary (session, CSRF, auth). Document each one.

## B. Transparency (GDPR Arts. 12–14)
- Privacy notice is linked from every page and from every form that collects data.
- Notice states controller, purposes, legal basis, recipients, transfers outside the EEA, retention, and rights.
- Notice names AI processing when AI features are used.
- Forms show purpose at point of collection. No pre-filled personal data.

## C. Data minimisation and forms (GDPR Art. 5(1)(c), Art. 25)
- Every input field maps to a documented need. Remove optional fields that are not used.
- Sensitive fields (date of birth, national ID, health) have an explicit legal basis.
- No personal data in URLs or query strings.
- Autocomplete and form persistence do not store sensitive fields on shared devices.

## D. Data subject rights (GDPR Arts. 15–22)
- Access and export endpoint covers all personal fields, including AI conversation history.
- Erasure or anonymisation path covers every store (DB, logs, caches, vector index, backups per documented policy).
- Rectification path exists for profile data.
- Objection and withdrawal of consent are possible without loss of basic service.
- Response within one month (Art. 12(3)), with an owner and a tracked workflow.

- Children: if under-16s (or the national age, 13 to 16) may use the service, consent needs a parent or guardian (Art. 8) and notices need age-appropriate wording. Check whether sign-up asks for age at all.
- Account deletion is self-service and removes the data in every store, not just the account row.

## E. Retention and erasure (GDPR Art. 5(1)(e))
- Every table, log, and store holding personal data has an explicit TTL, set at schema design.
- A scheduled job enforces TTL. Manual deletion is not a control.
- Soft-delete is followed by hard-delete after the erasure window.
- Backups have a documented retention and erasure approach.

## F. Logging and errors (GDPR Art. 5(1)(f), Art. 32)
- Never log passwords, tokens, session IDs, card numbers, national IDs, health data, or full request/response bodies that may contain personal data.
- Mask IPs (last octet for IPv4, last 80 bits for IPv6) in application logs.
- Structured logs use internal user IDs, not emails.
- Audit logs are separate from application logs, with their own retention and access.
- **Breach readiness (Arts. 33-34):** there is a way to detect and record a personal-data breach, a named owner, and a path to notify the supervisory authority within 72 hours and affected users where the risk is high. Flag if none exists.
- Errors return generic messages and a correlation ID (RFC 7807). No stack traces or DB errors to the client, and no personal data in messages.

## G. Security of processing (GDPR Art. 32, OWASP ASVS)
- TLS 1.2+ (prefer 1.3) with HSTS. No mixed content.
- Security headers: `Content-Security-Policy`, `Referrer-Policy: strict-origin-when-cross-origin` (or stricter), `X-Content-Type-Options: nosniff`, `frame-ancestors` (or `X-Frame-Options`), `Permissions-Policy`.
- Session cookies: `Secure`, `HttpOnly`, `SameSite=Lax` or `Strict`.
- Authentication: Argon2id or bcrypt (cost ≥ 12) for passwords. Rate limiting on login, password reset, and export.
- Authorisation: ownership checks on every resource. Identity comes from the session or JWT, never from the request body.
- No secrets in client bundles (`NEXT_PUBLIC_*` must not hold secrets). Secrets live in a KMS or secret manager. `.gitignore` covers `.env*`, `*.pem`, `*.key`.
- CORS: no `Access-Control-Allow-Origin: *` on authenticated APIs.
- Pre-commit secret scanning (`gitleaks` or `detect-secrets`).
- No production personal data in dev, staging, or CI. Use synthetic data (Faker, `@example.com`).

## H. Third parties, transfers, processors (GDPR Arts. 28, 44–49)
- Inventory every third-party script, iframe, font host, analytics, CDN, and AI API. Note its region.
- Each processor has a signed DPA. Each transfer outside the EEA has an adequacy decision (for example the EU-US Data Privacy Framework), or SCCs with a transfer impact assessment.
- Self-host fonts and static assets where practical to avoid transfers to third parties.
- Map subprocessors to the RoPA and the privacy notice.

## I. AI features (EU AI Act and GDPR)

Apply this section to any feature that calls a model, stores prompts or outputs, builds embeddings or a RAG index, or takes automated actions.

**AI literacy and transparency (AI Act Art. 4, Art. 50)**
- **Interaction (Art. 50(1)):** people are told they are talking to an AI system (chat, voice, agents) unless that is obvious from context. Check the first message, the UI label, and voice calls.
- **Generated content (Art. 50(2)):** providers of systems that generate synthetic text, audio, image, or video make the output machine-readable as AI-generated where technically feasible. Check whether the app only uses a third-party model (the model provider carries most of this) or also builds its own generator.
- **Deepfakes and published text (Art. 50(4)):** AI-generated or manipulated image, audio, or video that resembles real people, and AI text published to inform the public on matters of public interest, is disclosed. Flag voice cloning or realistic synthetic voices.
- **Emotion recognition or biometric categorisation (Art. 50(3)):** if any feature infers emotion from voice, text, or video, users must be informed, and some uses (workplace, education) are prohibited under Art. 5. Flag for counsel.
- **AI literacy (Art. 4):** staff who operate AI features have documented training.
- Confirm current obligations and dates against the official text (see "Time-sensitive facts").

**Risk classification (AI Act Art. 5, Annex III)**
- Check whether the use case is prohibited (Art. 5), high-risk (Annex III, for example employment, education, credit, essential services), or limited/minimal risk.
- High-risk systems need conformity assessment, risk management, data governance, logging, human oversight, and accuracy documentation. Flag for counsel.

**GDPR for AI (Arts. 5, 6, 9, 13–14, 22, 25, 35)**
- Identify the lawful basis for each AI processing step (prompt, retrieval, training, fine-tuning, logging). Consent or legitimate interest need a documented balancing test.
- Data minimisation for context: send the model only the fields the task needs. Redact or pseudonymise personal data before the model call where possible.
- Confirm the provider does not train on customer data by default, or that the opt-out is set. Check provider retention and processing region.
- Prompts, outputs, and conversation history are personal data. Apply retention TTLs and the same erasure and export rules as other data.
- RAG and vector stores: personal data in documents and embeddings must be erasable. Track source-to-chunk mapping so deletion removes embeddings too.
- Do not use personal data to train or fine-tune models without a separate lawful basis and notice (see EDPB Opinion 28/2024 on AI models).
- Automated decisions with legal or similarly significant effects (Art. 22): require human review or a valid exception, plus the right to contest.
- Run a DPIA before launch for AI processing that is large-scale, profiling, or uses new technology (Art. 35).
- Log model version, prompt template version, and decision-relevant output for audit. Do not log full prompts that contain personal data (see section F).

**AI security (OWASP Top 10 for LLM Applications, NIST AI RMF)**
- Prompt injection: treat user and retrieved content as untrusted. Separate system instructions from data.
- Data leakage: the model must not reveal other users' data. Enforce per-user retrieval filters.
- Output handling: sanitise model output before rendering (XSS) or running tools.
- Tool and agent permissions: least privilege, human confirmation for irreversible actions.
- Rate limiting and cost controls on AI endpoints.

**Documentation**
- Keep a model and data card per AI feature: purpose, data categories, providers, regions, retention, risk class, evaluation results, and known limits.

## J. Accessibility (EAA, EN 301 549, WCAG 2.2 AA)
- Target WCAG 2.2 AA. EN 301 549 V4.1.1 adopts WCAG 2.2, but the version currently cited in the Official Journal may still reference WCAG 2.1 (see "Time-sensitive facts"). State which one was used in the report.
- The EAA has applied to covered consumer-facing products and services since 28 June 2025. Check whether this product is in scope (e-commerce, consumer banking, e-books, communications services, and similar) and whether the microenterprise exemption applies.
- Check keyboard operation, focus visibility, contrast, form labels, error messages, and accessible cookie banner and dialogs.
- Consent banner and privacy settings must meet the same accessibility bar as the rest of the site.
- Provide an accessibility statement if the service is covered by the EAA.

## Report structure

```
# EU compliance review: <feature or page>

## Summary
<2 to 3 sentences: what was reviewed, the biggest risks, overall posture>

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
