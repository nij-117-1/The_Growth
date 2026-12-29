# GDPR guide (transparency, minimisation, rights, retention, logging, security, third parties)

## When it applies
Any personal data is processed, including account details, user content, logs, and IP addresses. AI data handling is in `ai-act.md`; cookies and storage are in `eprivacy.md`.

## Checks
### B. Transparency (GDPR Arts. 12–14)
- Privacy notice is linked from every page and from every form that collects data.
- Notice states controller, purposes, legal basis, recipients, transfers outside the EEA, retention, and rights.
- Notice names AI processing when AI features are used.
- Forms show purpose at point of collection. No pre-filled personal data.

### C. Data minimisation and forms (GDPR Art. 5(1)(c), Art. 25)
- Every input field maps to a documented need. Remove optional fields that are not used.
- Sensitive fields (date of birth, national ID, health) have an explicit legal basis.
- No personal data in URLs or query strings.
- Autocomplete and form persistence do not store sensitive fields on shared devices.

### D. Data subject rights (GDPR Arts. 15–22)
- Access and export endpoint covers all personal fields, including AI conversation history.
- Erasure or anonymisation path covers every store (DB, logs, caches, vector index, backups per documented policy).
- Rectification path exists for profile data.
- Objection and withdrawal of consent are possible without loss of basic service.
- Response within one month (Art. 12(3)), with an owner and a tracked workflow.

- Children: if under-16s (or the national age, 13 to 16) may use the service, consent needs a parent or guardian (Art. 8) and notices need age-appropriate wording. Check whether sign-up asks for age at all.
- Account deletion is self-service and removes the data in every store, not just the account row.

### E. Retention and erasure (GDPR Art. 5(1)(e))
- Every table, log, and store holding personal data has an explicit TTL, set at schema design.
- A scheduled job enforces TTL. Manual deletion is not a control.
- Soft-delete is followed by hard-delete after the erasure window.
- Backups have a documented retention and erasure approach.

### F. Logging and errors (GDPR Art. 5(1)(f), Art. 32)
- Never log passwords, tokens, session IDs, card numbers, national IDs, health data, or full request/response bodies that may contain personal data.
- Mask IPs (last octet for IPv4, last 80 bits for IPv6) in application logs.
- Structured logs use internal user IDs, not emails.
- Audit logs are separate from application logs, with their own retention and access.
- **Breach readiness (Arts. 33-34):** there is a way to detect and record a personal-data breach, a named owner, and a path to notify the supervisory authority within 72 hours and affected users where the risk is high. Flag if none exists.
- Errors return generic messages and a correlation ID (RFC 9457 problem details). No stack traces or DB errors to the client, and no personal data in messages.

### G. Security of processing (GDPR Art. 32, OWASP ASVS)
- TLS 1.2+ (prefer 1.3) with HSTS. No mixed content.
- Security headers: `Content-Security-Policy`, `Referrer-Policy: strict-origin-when-cross-origin` (or stricter), `X-Content-Type-Options: nosniff`, `frame-ancestors` (or `X-Frame-Options`), `Permissions-Policy`.
- Session cookies: `Secure`, `HttpOnly`, `SameSite=Lax` or `Strict`.
- Authentication: Argon2id or bcrypt (cost ≥ 12) for passwords. Rate limiting on login, password reset, and export.
- Authorisation: ownership checks on every resource. Identity comes from the session or JWT, never from the request body.
- No secrets in client bundles (`NEXT_PUBLIC_*` must not hold secrets). Secrets live in a KMS or secret manager. `.gitignore` covers `.env*`, `*.pem`, `*.key`.
- CORS: no `Access-Control-Allow-Origin: *` on authenticated APIs.
- Pre-commit secret scanning (`gitleaks` or `detect-secrets`).
- No production personal data in dev, staging, or CI. Use synthetic data (Faker, `@example.com`).

### H. Third parties, transfers, processors (GDPR Arts. 28, 44–49)
- Inventory every third-party script, iframe, font host, analytics, CDN, and AI API. Note its region.
- Each processor has a signed DPA. Each transfer outside the EEA has an adequacy decision (for example the EU-US Data Privacy Framework), or SCCs with a transfer impact assessment.
- Self-host fonts and static assets where practical to avoid transfers to third parties.
- Map subprocessors to the RoPA and the privacy notice.

## How to test
- **Transparency:** open the notice from each page and form that collects data, and compare it with the data inventory.
- **Minimisation:** trace each input field to where it is used.
- **Rights:** with a test account that has data in every feature, run export and deletion, then query each store, including files, vector indexes, and logs.
- **Ownership checks:** with two test accounts, try to read and change the other's records by changing IDs.
- **Retention:** find the job or database TTL that deletes each kind of data, and confirm it is scheduled.
- **Logs:** perform a sign-up, a failed login, and an error, then read what was logged.
- **Security headers and cookies:** inspect real responses, not only the config.
- **Third parties:** compare requests seen at runtime with the inventory.

Use test accounts and synthetic data only.

## What counts as a pass
- Pass: you saw the behaviour happen (export contains the data, deletion removed it, the other account was refused).
- Code that looks correct but was not run is Partial, with "code review only".
- Contracts, DPAs, and records you cannot see are Not checked, never Pass.

## Needs counsel
Legal basis, controller or processor role, DPAs, transfer mechanisms, special-category data, and whether a DPIA is required.
