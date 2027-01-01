# Theoretical Questions: architecture

This file lists the parts of Theoretical Questions, how a request travels through them, and what leaves the server. For the whole web app, see `../../../webui/architecture.md`.

## Parts

- **Route page** (`webui/src/app/(authenticated)/test-yourself/theoretical/page.tsx`): server component. Sets the title "Theoretical Questions" and wraps the form in `ToolSessions` with the tool id `practice.testing-portal.theoretical` and the label "question set" (picker mode).
- **Section layout** (`webui/src/app/(authenticated)/test-yourself/layout.tsx`): sign-in check, subject scope, touch sizes. Shared.
- **Form** (`webui/src/features/practice/testing-portal/components/forms/TheoreticalForm.tsx`): client component. Holds the topic, the example topics, the "More options" panel, the "Past Questions" box, the empty-state sample question, and the result area.
- **Form fields**: `forms/MoreOptions.tsx` and `forms/PastQuestionsField.tsx` (shared with the MCQ Generator).
- **Result list** (`components/results/TheoreticalResult.tsx`): the count heading, "Generate more", the view toggle, the progress strip with "Go to question N", the step navigator and the question cards.
- **Question card** (`components/results/TheoreticalQuestionCard.tsx`): the question, the focus label, the hint, the answer box, the image field, "Grade my answer", "Show a model answer", the feedback and the expert answer.
- **Grade display**: `webui/src/features/practice/grader/components/results/GraderFeedback.tsx` (the grader's feedback view, reused here).
- **Expert answer display**: `components/results/AnswerResult.tsx` (shared with Expert Answer).
- **Step navigator and view toggle**: `components/quiz/StepNavigator.tsx` and `components/quiz/ViewModeToggle.tsx` (shared with the MCQ Generator).
- **Progress helpers**: `lib/theoretical-progress.ts` (counts graded and answered questions, average score, "Answer a question, then grade it to see your score." text, and the next question to open).
- **Server actions**:
  - `webui/src/features/practice/testing-portal/actions/generateTheoretical.ts` (makes the questions).
  - `webui/src/features/practice/grader/actions/evaluate.ts`, function `evaluateTheoreticalAnswerAction` (grades one answer and its optional image).
  - `webui/src/features/practice/testing-portal/actions/generateAnswer.ts` (makes the model answer for "Show a model answer").
- **Shared generation helper**: `lib/generation.ts` (server only), with the theoretical instructions and the output schema: exactly the requested number of questions, each with a question text, a focus area and evaluation criteria of 10 to 1500 characters.
- **Saved draft and saved items**: `webui/src/features/learning/explainer/hooks/usePersistedForm.ts` (draft) and `hooks/usePersistedRecord.ts` (one record per question).
- **Session storage**: `webui/src/features/sessions/`.

## Server and browser split

- **Browser**: the form, the answer box, the image choice (kept in memory only), the progress strip, and the saved answers and grades (written through the session).
- **Server**: the model calls for the questions, the grade and the model answer, the image read, and the checks on input and output. The server stores nothing for this app; the saved copy is the session.
- **Why it matters**: the model key is read only on the server. The answer and image go to the server only when the person presses "Grade my answer".

## Request path

```text
Person presses "Generate Questions"
  → TheoreticalForm validates the fields (TheoreticalFormSchema, zod)
  → generateTheoreticalAction (server action)
      → recentPastQuestions (last 5 lines of Past Questions)
      → generateStructured (light tier: the form asks for "light")
      → runStructured: one forced tool call "return_theoretical_questions", zod check, one retry
  → persisted.setResult saves the draft (form + result) to the session
  → TheoreticalResult shows the questions
```

```text
Person presses "Grade my answer" on a question
  → TheoreticalQuestionCard checks there is an answer or an image
  → evaluateTheoreticalAnswerAction (server action, in the grader feature)
      → readImage (image type and size check, base64)
      → getLlmForCurrentUser (complex tier by default)
      → runStructured: one forced tool call "submit_grade", zod check, one retry
      → returns the grade
  → the grade is saved against the question (usePersistedRecord)
  → GraderFeedback shows the score, strengths, weaknesses, feedback, top fix and improved answer
```

```text
Person presses "Show a model answer" on a question
  → generateAnswerAction with the question, context, difficulty, format "paragraph"
  → the expert answer is saved against the question and shown with AnswerResult
```

## Connections to other apps

- **Performance Grader**: shares the grading action and the feedback view. The grade in this app is the same kind of result. See `../performance-grader/architecture.md`.
- **Expert Answer**: shares the model answer action and its display.
- **MCQ Generator**: shares the step navigator, the view toggle and the past questions field.

## AI and external calls

- **What runs on the server**: question generation (light tier), grading (the person's default model, complex tier), and model answers (complex tier by default). Each uses the person's model profile from `webui/src/features/ai/lib/llm.ts`.
- **What user data is sent**:
  - For questions: topic, question type, count, difficulty, context, source context (up to 5000 characters), up to 5 past questions and custom instructions.
  - For grading: the context (as "scenario"), the question, the evaluation criteria (as "target objective"), the expected level (the difficulty), the answer text, and the image if one is attached.
  - For model answers: the question, the context, the difficulty, and the format "paragraph".
- **What comes back**: the questions; for grading, a score from 0 to 10, strengths, weaknesses, feedback, top fix, improved answer and a met or not-met verdict; for model answers, the expert answer.
- **What the person sees on failure**:
  - Question generation: the error message in a red box under the button; the draft is kept.
  - "Generate more" failure: "Couldn't add more questions." followed by the error and "Your current questions are unchanged."
  - Grading: "Write an answer or attach an image before grading." when both are empty (checked on the page); otherwise the error text in a red box under the answer. The answer is kept.
  - Model answer: the error text in a red box under the card.
  - No model profile or rate limit: the messages listed in README, Access.
- **On-screen warning**: "Grading sends the question and your answer or image to an AI model. Leave out personal information." (`AiDataNote` in `TheoreticalQuestionCard.tsx`). The form shows the general note: "What you enter here is sent to an AI model to create this result. Leave out personal or confidential information."
- **eu-compliance-review applies**: typed answers and images are sent to an AI model and kept in the person's session.
