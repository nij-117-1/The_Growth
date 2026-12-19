# Checklist A to H: consent, transparency, minimisation, rights, retention, logging, security, third parties

Use with `SKILL.md`. Score each item Pass, Partial, Fail, or Not applicable, cite the article, and give file or test evidence.

Contents: A Cookies and consent, B Transparency, C Minimisation, D Data subject rights, E Retention, F Logging and errors, G Security of processing, H Third parties and transfers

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
