# ISO standards and certifications: readiness mapping

Contents: 1 What they are, 2 What this skill can and cannot do, 3 Which to suggest, 4 ISO 27001 evidence map, 5 ISO 27701 evidence map, 6 ISO 42001 evidence map, 7 SOC 2

## 1. What they are
ISO standards of this kind are **management-system** standards. An accredited auditor certifies the organization's processes (policies, risk assessment, roles, reviews, internal audits), not a codebase. Code and configuration supply evidence for some controls.

| Standard | What it certifies | Best fit for this app |
|---|---|---|
| **ISO/IEC 27001:2022** | Information security management system (ISMS), with Annex A controls (93) | The baseline. Evidence for GDPR Art. 32, NIS2 risk measures, and customer security questionnaires |
| **ISO/IEC 27701:2025** | Privacy information management system (PIMS). The 2025 edition is standalone and can be certified without 27001, though it still pairs well with it | Shows GDPR-aligned privacy governance for a controller or processor |
| **ISO/IEC 42001:2023** | AI management system (AIMS): AI policy, impact assessment, lifecycle controls, oversight | Useful because the app has many AI features. Supports AI Act governance but does not by itself prove AI Act compliance |
| ISO/IEC 27017 / 27018 | Cloud security controls / protection of personal data in public cloud | Add-ons if the app is sold as a cloud service |

Certification does not equal legal compliance with GDPR, NIS2, or the AI Act. It is supporting evidence.

## 2. What this skill can and cannot do
- **Can:** map technical findings to control themes, point out missing evidence (for example no access reviews, no backup restore test), and produce a readiness gap list.
- **Cannot:** certify, run an internal audit, write the ISMS policies, or decide scope, risk acceptance, or the Statement of Applicability. Those are organizational and need a named owner and, for certification, an accredited body.
- Never say the app "is ISO certified" or "meets ISO 27001". Say "technical evidence found for X, missing for Y".

## 3. Which to suggest
Ask first: do customers, tenders, or contracts ask for it? Certification costs real time and money, so do not recommend it for its own sake.
- Selling to businesses or the public sector: start with ISO 27001.
- Heavy personal-data processing or acting as a processor: add ISO 27701.
- AI is a core product feature: add ISO 42001 after 27001 is stable.
- Only need to show a baseline cheaply: the technical checks in sections G and H plus a documented policy set may be enough for now.

## 4. ISO 27001 evidence map (Annex A themes, 2022)
Report as Evidence found / Partial / Missing / Organizational (not code).

| Theme | Technical evidence to look for in this app |
|---|---|
| Organizational (A.5) | Asset and dependency inventory, supplier list with DPAs, an incident response plan, backup and continuity plan |
| People (A.6) | Mostly organizational: training records, joiner/leaver process |
| Physical (A.7) | Mostly hosting provider's responsibility: note the provider's certifications |
| Technological (A.8) | Access control and least privilege, MFA, secrets management, encryption in transit and at rest, logging and monitoring, vulnerability management and dependency scanning, secure development and code review, backup with tested restore, network and environment separation, data masking, configuration management |

Specific checks that are easy to run: dependency audit (`npm audit`), secrets scan, security headers, session settings, a test of backup restore, log coverage for auth and admin events, separation of dev and production data, and whether a `security.txt` and a disclosure policy exist.

## 5. ISO 27701 evidence map
- Record of processing activities (RoPA), legal basis per activity, and processor or controller role clearly defined
- Data subject request workflow with an owner, timers, and tests of export and erasure
- Retention schedule enforced by jobs
- Privacy by design in change management: a DPIA or privacy review step for new features
- Processor management: DPAs, subprocessor list, transfer mechanisms
- Breach handling process (72-hour path)

## 6. ISO 42001 evidence map
- An AI inventory: each AI feature, its purpose, model and provider, data used, region, and risk class
- AI policy and named responsibility
- AI impact assessment per feature (affected people, misuse, bias, error cost)
- Lifecycle controls: prompt and model versioning, evaluation results, change approval, rollback
- Human oversight and a way to contest or correct outputs
- Monitoring of quality and incidents, with logs that avoid raw personal data
- Third-party AI supplier review (terms, training-on-customer-data setting, retention)
- The model and data card per feature (same artifact the main skill asks for in section I)

## 7. SOC 2 (not ISO)
SOC 2 is an AICPA attestation report (Security, Availability, Confidentiality, Processing Integrity, Privacy). It is common with US customers and overlaps heavily with ISO 27001 controls. Mention it only if US business customers ask. Do not treat it as an EU requirement.
