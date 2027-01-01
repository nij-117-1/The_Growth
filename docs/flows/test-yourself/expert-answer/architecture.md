# Expert Answer: architecture

This file lists the parts of Expert Answer, how a request travels through them, and what leaves the server. For the whole web app, see `../../../webui/architecture.md`.

## Parts

- **Route page** (`webui/src/app/(authenticated)/test-yourself/expert-answer/page.tsx`): server component. Sets the page title "Expert Answer" and the metadata, and wraps the form in `ToolSessions` with the tool id `practice.testing-portal.answer` and the label "answer" (picker mode).
- **Section layout** (`webui/src/app/(authenticated)/test-yourself/layout.tsx`): sign-in check, subject scope, touch sizes. Shared.
- **Form** (`webui/src/features/practice/testing-portal/components/forms/AnswerForm.tsx`): client component. Holds the question box, the example questions, the folded "More options" panel (context, difficulty, response format, custom instructions), the follow-up ask function, and the result area.
- **Result** (`components/results/AnswerResult.tsx`): the heading "Expert Answer", the question it answers, the answer text, the folded key concepts, the follow-up buttons, the AI label and the result actions.
- **Past results** (`webui/src/features/learning/explainer/components/ResultHistory.tsx`): the list of saved answers with "Open" and "Clear history".
- **Shared helpers**:
  - `lib/answer-label.ts`: makes the short label for a past result from its question (up to 80 characters, cut at a word; "Untitled question" if empty).
  - `lib/generation.ts` (server only): the expert instructions, the output schema, and the call.
  - `types/index.ts`: the form and answer schemas, including the four response formats.
- **Server action** (`webui/src/features/practice/testing-portal/actions/generateAnswer.ts`): validates the input, builds the prompt sections, calls the model, and checks the output.
- **Saved draft hook**: `webui/src/features/learning/explainer/hooks/usePersistedForm.ts`.
- **Past results hook**: `webui/src/features/learning/explainer/hooks/useResultHistory.ts` (keeps the newest 20 entries).
- **Session storage**: `webui/src/features/sessions/`.

## Server and browser split

- **Browser**: the form, the examples, the follow-up buttons, the past results list, and the copy and download controls. Past results and the draft are saved through the session.
- **Server**: the model call and the checks on the input and the output. The server does not keep the answer. The saved copy is in the session.
- **Why it matters**: the model key is read only on the server.

## Request path

```text
Person presses "Generate Answer" (or a follow-up question button)
  → AnswerForm validates the fields (AnswerFormSchema, zod)
  → generateAnswerAction (server action)
      → safeParse the input
      → generateStructured → getLlmForCurrentUser (complex tier by default)
      → model must return answer_text, key_concepts_covered and follow_up_questions
      → runStructured: one forced tool call "return_expert_answer", zod check, one retry on failure
      → safeParse the output, adds status "success"
  → the page stamps the answer with the question it responds to
  → persisted.setResult saves the draft and the answer to the session
  → history.add saves the answer to Past results (newest 20)
  → AnswerResult shows the answer
```

```text
Person presses "Open" on a past result
  → the form is reset to that entry's inputs (keeping defaults)
  → the answer is shown, and on a phone the result page opens
```

## Connections to other apps

- **MCQ Generator, Theoretical Questions, Solve an MCQ**: the same shell and hooks, with separate forms and saved keys. No data is read from them.
- **Sessions**: this tool's sessions are separate from other tools' sessions.

## AI and external calls

- **What runs on the server**: `generateAnswerAction`, calling the person's configured model (complex tier by default).
- **What user data is sent**: the question, the context, the difficulty, the response format (with underscores turned into spaces), and the custom instructions, in labelled sections.
- **What comes back**: the answer text (at least 40 characters), the key concepts (1 to 12 items, each at least 2 characters), and up to 6 follow-up questions. The page shows the first 3 follow-ups.
- **What the person sees on failure**:
  - No model profile or rate limit: the messages in README, Access.
  - Output rejected after one retry: the error message from the helper, in a red alert under the button. The question is kept.
- **Disclosure**: the default data note is shown above the button: "What you enter here is sent to an AI model to create this result. Leave out personal or confidential information." (`AiDataNote` in `components/AiNotice.tsx`).
- **eu-compliance-review applies**: typed text is sent to an AI model, and the question, answers and follow-ups are saved in the person's session and in Past results.
