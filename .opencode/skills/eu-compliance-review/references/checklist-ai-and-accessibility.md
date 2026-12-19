# Checklist I and J: AI features and accessibility

Use with `SKILL.md`. Re-check AI Act dates and EN 301 549 status against official sources before reporting.

Contents: I AI features (AI Act and GDPR), J Accessibility (EAA, EN 301 549, WCAG 2.2 AA)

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
