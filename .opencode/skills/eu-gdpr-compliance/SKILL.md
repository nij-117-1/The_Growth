---
name: eu-gdpr-compliance
description: Evaluate and improve a web application or AI feature for EU compliance - GDPR, ePrivacy cookie rules, EU AI Act transparency, and EAA/EN 301 549 (WCAG 2.2 AA). Use when asked "is this GDPR-compliant", to review a page, consent banner, form, API, logging, retention, analytics, or any feature that processes personal data, including LLM, RAG, or AI-agent features.
---

# EU GDPR & AI Compliance Evaluation

Technical compliance evaluation for engineers. Produces evidence and fixes, not legal advice. Flag every legal judgement for DPO or counsel review.

> Golden rule: collect less, store less, expose less, retain less.

## Scope
- Web pages (`webui/`): consent, cookies, trackers, privacy notice, forms, accessibility.
- Backend/API and logs: personal data handling, access control, retention.
- AI features: data sent to models, model outputs, retrieval stores, human oversight.
- Out of scope: Android native code (report only), legal contracts (flag for counsel).

## Workflow

1. **Inventory**: list every personal-data flow (forms, cookies, localStorage, third-party scripts, API calls, logs, AI calls). Record the purpose and legal basis for each in RoPA format.
2. **Evaluate** each area below and score it: Pass / Partial / Fail / Not applicable. Cite the article.
3. **Measure** when possible: run the app, check cookies before consent, check network requests on first load, and check keyboard and contrast (see the `mobile-ux` skill for layout checks).
4. **Report** findings ordered by severity (Critical, High, Medium, Low) with file paths, the legal basis, and a concrete fix.
5. **Implement** only approved fixes. Keep desktop behaviour unchanged unless asked.
6. **Verify**: run `npm run lint` and `npm run build` in `webui`, then re-run the checks.

## A. Cookies, trackers, consent (ePrivacy Art. 5(3), GDPR Art. 4(11), Art. 7)
- No non-essential cookie, localStorage item, pixel, or script runs before consent. Check on first load with an empty profile.
- Consent banner: "Reject all" on the first layer with equal prominence to "Accept all". No pre-ticked boxes. No dark patterns (low-contrast reject, hidden reject, nudging).
- Granular categories (necessary, analytics, marketing). Only necessary cookies are on by default.
- Consent is recorded with timestamp and version, stored separately from profile data.
- Withdrawal is as easy as consent: a persistent "Cookie settings" link in the footer.
- Honour Global Privacy Control (GPC) where required by national law.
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
- Users know they are interacting with AI. AI-generated content is labelled where required.
- Staff who operate AI features have documented training (AI literacy).
- Confirm current obligations and dates for the system's risk class against the latest official text, since timelines have been changing.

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
- Target WCAG 2.2 AA. EN 301 549 V4.1.1 adopts 2.2, but the currently cited version still references WCAG 2.1. State which one was used in the report.
- Check keyboard operation, focus visibility, contrast, form labels, error messages, and accessible cookie banner and dialogs.
- Consent banner and privacy settings must meet the same accessibility bar as the rest of the site.
- Provide an accessibility statement if the service is covered by the EAA.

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
- Re-check AI Act dates and EN 301 549 status before reporting, as they change.
