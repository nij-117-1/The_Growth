# MCQ Generator: requirements

Status meanings: **Built** (the code does it and was read in source); **Partial** (part is in the code); **Not built**; **Unknown** (the code does not settle it). No behaviour was run in a browser, so every status here comes from reading the source (see README, Open questions).

## Functional requirements

- **MCQS-FR-01** (Built): The person can ask for 1 to 10 multiple-choice questions on a topic.
  - Acceptance: with a topic and a count of 3, the form returns a set of 3 questions, each with options A to D, one correct letter and an explanation.
  - Source: `McqFormSchema` in `webui/src/features/practice/testing-portal/types/index.ts`; `mcqOutput` in `lib/generation.ts`; `generateMcqAction` in `actions/generateMcq.ts`.
- **MCQS-FR-02** (Built): Required fields stop the request and show a message.
  - Acceptance: an empty Topic shows "Topic is required" and no request is sent.
  - Source: `McqFormSchema` in `types/index.ts`; field error shown in `McqForm.tsx`.
- **MCQS-FR-03** (Built): The correct option is not always the same letter.
  - Acceptance: options are shuffled after generation, and the correct letter moves with its option. A question whose explanation or option names a letter is left unshuffled.
  - Source: `shuffleOptions` in `lib/shuffle.ts`; called in `generateMcq.ts`.
- **MCQS-FR-04** (Built): Each answer is checked at once, with the explanation shown after it.
  - Acceptance: clicking an option shows "Correct — X" or "Wrong — correct answer: X" and the "Why" text, and the option is marked.
  - Source: `McqQuestionCard.tsx`.
- **MCQS-FR-05** (Built): Answers are kept after a refresh and in a session.
  - Acceptance: answer two questions, reload the page, and the same answers and score show.
  - Source: `hooks/usePersistedRecord.ts`; `components/quiz/McqQuiz.tsx` (`${storageKey}.answers`); `webui/src/features/sessions/lib/session-repo.ts`.
- **MCQS-FR-06** (Built): The person can answer in one-by-one or list view, and use the keys A to D and the arrows in one-by-one view.
  - Acceptance: with one-by-one selected, pressing "B" answers the current question and the right arrow moves to the next question. Keys do not act while typing in a field.
  - Source: `components/quiz/McqQuiz.tsx` (`handleKeyDown`); `lib/quiz-keys.ts`; `ViewModeToggle.tsx`.
- **MCQS-FR-07** (Built): The person can say how sure they were, and the end summary names wrong answers given with "Sure".
  - Acceptance: after an answer, "How sure were you?" offers "Guessed", "Fairly sure" and "Sure". When all are answered, a wrong "Sure" answer appears in the summary with "Re-read question N".
  - Source: `lib/quiz-progress.ts` (`CONFIDENCE_OPTIONS`, `summarizeQuiz`); `McqQuiz.tsx`.
- **MCQS-FR-08** (Built): "Generate more" adds questions and keeps the current ones.
  - Acceptance: after a set of 3, "Generate more" shows 3 more questions after them (the earlier 3 stay). If the run fails, the message "Couldn't add more questions." appears and the set is unchanged.
  - Source: `McqForm.tsx` (`handleGenerateMore`, `appendTool`); `McqResult.tsx`.
- **MCQS-FR-09** (Built): Questions already made are not repeated.
  - Acceptance: the last 5 lines of "Past Questions" are sent to the model, and the prompt says not to repeat them.
  - Source: `lib/pastQuestions.ts` (`MAX_PAST_QUESTIONS = 5`); `MCQ_INSTRUCTIONS` in `lib/generation.ts`.
- **MCQS-FR-10** (Built): The person can ask the AI to check one answer. If the AI picks a different option from the key, the card says so.
  - Acceptance: "Doubt the answer? Ask AI again" shows a solution; if it differs from the key, the notice "The AI recheck picked X, but the answer key says Y. Read both explanations before you decide which is right." appears.
  - Source: `McqQuestionCard.tsx`; `solveMcqAction` in `webui/src/features/practice/testing-portal/actions/solveMcq.ts`.
- **MCQS-FR-11** (Built): A finished set can be discarded only after a second tap.
  - Acceptance: the first tap on "New set" changes the label to "Tap again to discard this set of N questions"; a tap after 4 seconds does nothing.
  - Source: `McqQuiz.tsx` (`CONFIRM_WINDOW_MS = 4000`, `handleNewSet`).
- **MCQS-FR-12** (Built): The set can be copied or downloaded as Markdown, with answers and reasons.
  - Acceptance: "Copy" puts text with each question, its options, "**Answer:**" and "**Why:**" on the clipboard; "Download" saves `mcq-set.md`.
  - Source: `McqResult.tsx` (`getText`); `webui/src/features/learning/explainer/components/ResultActions.tsx`.
- **MCQS-FR-13** (Built): The app names the output as AI-generated and says what data is sent.
  - Acceptance: the text "AI-generated. Check important facts before you rely on them." shows under the result, and "What you enter here is sent to an AI model to create this result. Leave out personal or confidential information." shows above the submit button.
  - Source: `components/AiNotice.tsx`.
- **MCQS-FR-14** (Built): The person can reset the form to defaults (two taps) and clear a session's draft (two taps).
  - Acceptance: "Reset to defaults" changes to "Tap again to reset" and then resets form and result.
  - Source: `webui/src/features/learning/explainer/components/DraftStatus.tsx`; `usePersistedForm.ts` (`resetDraft`, `clearDraft`).
- **MCQS-FR-15** (Built): AI calls are rate limited per person.
  - Acceptance: above 30 calls a minute (the default), the person sees "You have made many AI requests in a short time. Wait a minute and try again."
  - Source: `webui/src/features/ai/lib/llm.ts` (`DEFAULT_AI_CALLS_PER_MINUTE = 30`, `AiRateLimitError`).

## Non-functional requirements

- **MCQS-NFR-01** (Built): Touch targets are at least 44 pixels on phones and on tablets and landscape phones.
  - Acceptance: option buttons, step buttons and confidence buttons have a minimum height of 44 pixels at those widths.
  - Source: `McqQuestionCard.tsx` (`min-h-11`, `lg:h-7`); `webui/src/app/(authenticated)/test-yourself/layout.tsx` (`TOUCH_SIZES`).
- **MCQS-NFR-02** (Built): Text fields use 16 pixels on phones and tablets, so the phone does not zoom on focus.
  - Acceptance: inputs and text areas in this section have text size 16 pixels at those widths.
  - Source: `layout.tsx` (`md:max-lg:[&_input]:text-base` and related rules).
- **MCQS-NFR-03** (Built): Score and result changes are announced to screen readers.
  - Acceptance: the score line is `aria-live="polite"`; the result line under each question is `role="status"`; errors use `role="alert"`.
  - Source: `McqQuiz.tsx`; `McqQuestionCard.tsx`; `FormActions.tsx`.
- **MCQS-NFR-04** (Built): Motion is reduced for people who ask for it.
  - Acceptance: spinners use `motion-safe:animate-spin`; the error slide-in uses `motion-reduce:animate-none`.
  - Source: `McqQuestionCard.tsx`; `FormActions.tsx`.
- **MCQS-NFR-05** (Built): The model key and the model call stay on the server.
  - Acceptance: `generation.ts` imports `server-only`; the browser only calls server actions.
  - Source: `lib/generation.ts` (first import); `webui/AGENTS.md`, section "Data and AI calls".
- **MCQS-NFR-06** (Partial): The person's data is kept in their session until they delete it, with a limit of 100 sessions per tool.
  - Acceptance: "MAX_SESSIONS_PER_TOOL = 100" is enforced by the session store. Retention time: not set in code (Unknown).
  - Source: `webui/src/features/sessions/lib/session-repo.ts`.
- **MCQS-NFR-07** (Unknown): Language. All on-screen text is written in English in the source. No setting for other languages was found in the files read. Needs a product decision.
  - Source: the strings in `McqForm.tsx`, `McqQuestionCard.tsx`, `McqQuiz.tsx`.
