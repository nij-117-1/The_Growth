# Compliance evidence map: SOC 2 and ISO 27001

Contents: 1 What this is and is not, 2 SOC 2 Trust Services Criteria map, 3 ISO 27001:2022 Annex A map, 4 Other frameworks, 5 How to report

## 1. What this is and is not
SOC 2 and ISO 27001 do not test code. They test whether an **organization** runs controls consistently: written policies, defined owners, recurring reviews, and evidence that each control operated. A CPA firm (SOC 2) or an accredited certification body (ISO 27001) gives the opinion or certificate.

This skill can help in three ways:
1. Find technical control gaps that an auditor will flag (no MFA, no audit logs, secrets in code, no backup restore test).
2. Point to existing technical evidence (CI config showing required reviews, logging settings, encryption settings).
3. Produce a gap list the team can turn into tickets.

This skill cannot:
- certify or attest anything, or say the product "is SOC 2 compliant" or "meets ISO 27001". Use "technical evidence found", "partial", "missing", or "organizational, not visible in code".
- cover policies, risk assessments, HR checks, training, board oversight, vendor contracts, or physical security. Mark those as **Organizational**.
- prove a control operated over time. SOC 2 Type II needs evidence across a period (often 3 to 12 months), not a snapshot.

Do not recommend certification for its own sake. Ask whether customers or tenders require it. SOC 2 is common with US business customers, ISO 27001 with EU and global enterprises; they overlap heavily.

## 2. SOC 2 map (AICPA Trust Services Criteria)
Security (the Common Criteria, CC1 to CC9) is required in every SOC 2 report. Availability, Confidentiality, Processing Integrity, and Privacy are added only if in scope.

| Criteria | Theme | Technical evidence to look for | Often organizational |
|---|---|---|---|
| CC1 | Control environment | Mostly not code | Code of conduct, roles, oversight, background checks |
| CC2 | Communication | Security contact (`security.txt`), status page, documented system description | Policy distribution, customer commitments |
| CC3 | Risk assessment | Threat model or risk register tied to the code and systems | Annual risk assessment, fraud risk |
| CC4 | Monitoring of controls | Scanner results in CI, alerting, periodic review artifacts | Internal audit, management review |
| CC5 | Control activities | Controls enforced in tooling (branch protection, required checks) | Policies and procedures |
| CC6.1 to CC6.3 | Logical access | SSO and MFA enforced, least-privilege roles, role-based access in the app and cloud, no shared accounts, access removed on departure, quarterly access reviews | Joiner, mover, leaver process |
| CC6.4 to CC6.5 | Physical access, disposal | Provider attestations for hosting | Office and device controls |
| CC6.6 to CC6.8 | Boundary protection, transmission, malware | TLS everywhere, firewalls and security groups, WAF, encryption at rest, endpoint and image scanning, restricted data export | Device management |
| CC7.1 to CC7.2 | Detection and monitoring | Central logs, security event alerts, vulnerability scans, intrusion or anomaly detection | On-call process |
| CC7.3 to CC7.5 | Incident response and recovery | Incident runbooks, postmortems, tested restore | Incident policy, drills, customer notification |
| CC8.1 | Change management | Pull requests with required review, protected main branch, CI tests, separate environments, deploy approvals, rollback, no direct production edits | Change policy |
| CC9.1 to CC9.2 | Risk mitigation, vendors | Vendor and dependency inventory, DPAs, vendor security reviews | Contracts, vendor risk program |
| A1 | Availability | Redundancy, backups with restore tests, monitoring and uptime, capacity limits, disaster-recovery plan | RTO and RPO commitments |
| C1 | Confidentiality | Data classification, encryption, access limits, retention and secure deletion | Confidentiality agreements |
| PI1 | Processing integrity | Input validation, reconciliation checks, idempotency, error handling, data quality monitoring | Definitions of complete and accurate processing |
| P1 to P8 | Privacy | Notice, consent, access and deletion workflows, retention (see `eu-compliance-review`) | Privacy program |

## 3. ISO/IEC 27001:2022 Annex A map
Clauses 4 to 10 (scope, leadership, risk assessment and treatment, internal audit, management review, improvement) are organizational. Annex A has 93 controls in four themes.

| Theme | Technical evidence to look for in the repo and infrastructure |
|---|---|
| A.5 Organizational | Asset and dependency inventory, supplier list, secure-development policy, incident process, backup and continuity plan, information classification, access control rules, threat intelligence use |
| A.6 People | Mostly organizational: training records, onboarding and offboarding, confidentiality terms |
| A.7 Physical | Hosting provider certifications (inherit, but note them) |
| A.8 Technological | Endpoint and privileged access control (A.8.2, A.8.5 MFA), restricted data access (A.8.3), secrets and cryptography (A.8.24), vulnerability management (A.8.8), configuration management (A.8.9), data deletion and masking (A.8.10, A.8.11), logging and monitoring (A.8.15, A.8.16), network security and segregation (A.8.20 to A.8.22), secure coding, code review, and testing (A.8.25 to A.8.29), separation of environments (A.8.31), change management (A.8.32), backup (A.8.13), redundancy (A.8.14), web filtering and DLP (A.8.12, A.8.23) |

## 4. Other frameworks (mention only if asked)
- **ISO/IEC 27701** (privacy) and **ISO/IEC 42001** (AI management): see `eu-compliance-review/references/iso-and-certifications.md`.
- **NIST CSF 2.0, NIST SP 800-53, CIS Controls v8**: use as a checklist for what to implement; CIS Controls give a prioritized, practical order for small teams.
- **PCI DSS** only if cardholder data is stored, processed, or transmitted. Prefer a payment provider so card data never touches your systems.
- **HIPAA, FedRAMP, CMMC** are separate regimes with their own scope and assessors; flag for specialists.
- **NIS2, DORA, Cyber Resilience Act** (EU): see `eu-compliance-review/references/other-eu-regulations.md`.

## 5. How to report in Readiness mode
Add this to the report:

```
## Compliance readiness (engineering evidence only, not an audit)
Framework: SOC 2 (Security + <other criteria>) | ISO 27001:2022
| Control | Status | Evidence found (file, setting, tool) | Gap | Owner suggestion |
Status is one of: Evidence found, Partial, Missing, Organizational (not visible in code).

### Highest-value gaps to close first
<ordered list; MFA and SSO, access reviews, branch protection and required reviews, centralized logging and alerts, backup restore test, vulnerability scanning in CI, secrets management, vendor inventory, incident runbook>

### Needs people and process, not code
<policies, risk assessment, training, vendor program, internal audit>
```

Typical early-stage priorities, in order of payoff: enforce MFA and SSO, protect the main branch with required reviews and CI, centralize logs and alerts, scan dependencies, secrets, and images in CI, test restoring a backup, write and test an incident runbook, keep a vendor and asset inventory, then add recurring access reviews with saved evidence. Suggest compliance automation tools (evidence collection platforms) only as an option, not a requirement.
