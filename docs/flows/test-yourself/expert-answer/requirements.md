# Expert Answer: requirements

Status meanings: **Built** (the code does it, read in source); **Partial**; **Not built**; **Unknown** (the code does not settle it). Nothing was run in a browser.

## Functional requirements

- **EXPERT-ANSWER-FR-01** (Built): The person can ask one question and get a model answer with key concepts.
  - Acceptance: with a question, context, difficulty and format, the result shows "Expert Answer", "Question:" with the question, the answer text and "Key concepts (N)".
  - Source: `AnswerFormSchema` and `AnswerResponseSchema` in `webui/src/features/practice/testing-portal/types/index.ts`; `generateAnswerAction` in `actions/generateAnswer.ts`; `AnswerResult.tsx`.
- **EXPERT-ANSWER-FR-02** (Built): Required fields stop the request with a message.
  - Acceptance: an empty question shows "Question is required" and no request is sent.
  - Source: `AnswerFormSchema`.
- **EXPERT-ANSWER-FR-03** (Built): The answer format can be chosen from four options.
  - Acceptance: "Response Format" offers Bullet Points, Paragraph, Step-by-Step and Technical Whitepaper, and the chosen one shapes the answer.
  - Source: `responseFormatOptions` in `lib/options.ts`; `AnswerFormSchema`; `ANSWER_INSTRUCTIONS` in `lib/generation.ts`.
- **EXPERT-ANSWER-FR-04** (Built): Up to three likely follow-up questions can be asked in one press.
  - Acceptance: "They might ask next" shows up to three buttons; pressing one sets the question and runs at once.
  - Source: `AnswerResult.tsx` (`followUps`, `onAsk`); `AnswerForm.tsx` (`ask`).
- **EXPERT-ANSWER-FR-05** (Built): Each answer shows the question it responds to.
  - Acceptance: the "Question:" line shows the question text for answers saved with it.
  - Source: `AnswerForm.tsx` (`stamped`); `AnswerResult.tsx`.
- **EXPERT-ANSWER-FR-06** (Built): Past answers are kept, newest first, up to 20, and can be reopened.
  - Acceptance: after three answers, Past results lists three entries; "Open" shows that answer and its inputs; a twenty-first answer removes the oldest.
  - Source: `useResultHistory.ts` (`RESULT_HISTORY_LIMIT = 20`); `ResultHistory.tsx`; `answer-label.ts`.
- **EXPERT-ANSWER-FR-07** (Built): Past results can be cleared with two taps.
  - Acceptance: "Clear history" shows "Tap again to clear all" once; a second tap within 4 seconds clears all.
  - Source: `ResultHistory.tsx` (`CONFIRM_WINDOW_MS = 4000`).
- **EXPERT-ANSWER-FR-08** (Built): The answer can be regenerated and copied or downloaded.
  - Acceptance: "Regenerate" runs again with current inputs; "Copy" and "Download" (`expert-answer.md`) include the key concepts line when present.
  - Source: `AnswerResult.tsx` (`getText`, `onRegenerate`); `ResultActions.tsx`.
- **EXPERT-ANSWER-FR-09** (Built): The answer is labelled AI-generated and the data sent is stated.
  - Acceptance: "AI-generated. Check important facts before you rely on them." shows with the answer; the data note shows above the button.
  - Source: `AiNotice.tsx`; `AnswerForm.tsx` (`AiDataNote`).
- **EXPERT-ANSWER-FR-10** (Built): Inputs and answers survive a refresh within a session.
  - Acceptance: after an answer and a reload, the form values and the answer are still shown.
  - Source: `usePersistedForm.ts`; `webui/src/features/sessions/lib/session-repo.ts`.
- **EXPERT-ANSWER-FR-11** (Built): Errors keep the question.
  - Acceptance: a failed answer shows a red alert under "Generate Answer" and the typed question stays.
  - Source: `FormActions.tsx`; `useToolRequest.ts`.

## Non-functional requirements

- **EXPERT-ANSWER-NFR-01** (Built): Touch targets are at least 44 pixels on phones, tablets and landscape phones.
  - Source: `AnswerForm.tsx` (`min-h-11`); `AnswerResult.tsx`; `webui/src/app/(authenticated)/test-yourself/layout.tsx`.
- **EXPERT-ANSWER-NFR-02** (Built): Field text is 16 pixels on phones and tablets.
  - Source: `layout.tsx`.
- **EXPERT-ANSWER-NFR-03** (Built): The model key and the model call stay on the server.
  - Source: `lib/generation.ts` (`import "server-only"`).
- **EXPERT-ANSWER-NFR-04** (Partial): Retention of past answers.
  - Acceptance: capped at 20 entries and 100 sessions per tool. No time limit was found (Unknown).
  - Source: `useResultHistory.ts`; `session-repo.ts`.
- **EXPERT-ANSWER-NFR-05** (Unknown): Language. All on-screen text is English in the source; no setting for other languages was found.
  - Source: `AnswerForm.tsx`, `AnswerResult.tsx`.
