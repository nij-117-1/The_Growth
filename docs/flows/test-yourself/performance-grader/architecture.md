# Performance Grader: architecture

This file lists the parts of the Performance Grader, how a request travels through them, and what leaves the server. For the whole web app, see `../../../webui/architecture.md`.

## Parts

- **Route page** (`webui/src/app/(authenticated)/test-yourself/grader/page.tsx`): server component. Sets the title and the description, and wraps the workbench in `ToolSessions` with the tool id `practice.grader` and the label "grading" (picker mode).
- **Section layout** (`webui/src/app/(authenticated)/test-yourself/layout.tsx`): sign-in check, subject scope, touch sizes. Shared.
- **Workbench** (`webui/src/features/practice/grader/components/pages/GraderWorkbench.tsx`): client component for this route. Holds the form, the photo choice, the example, the trail logic, and the result area. Its top comment records the design exceptions.
- **Report** (`webui/src/features/practice/grader/components/results/GraderReport.tsx`): the score, band word, objective badge, the trail chart, "Fix this first", strengths, weaknesses, "How to improve", the folded stronger answer, the folded full analysis, and the result actions. Also holds `GraderExample`, the empty state.
- **Older form** (`webui/src/features/practice/grader/components/pages/GraderPage.tsx`): still rendered by the Testing Portal page, not by this route. Uses the same key and action.
- **Feedback view** (`webui/src/features/practice/grader/components/results/GraderFeedback.tsx`): a compact feedback view used by the theoretical question card.
- **Trail logic** (`webui/src/features/practice/grader/lib/attempts.ts`): keeps up to six scores for one question, replaces the last point when the same answer is graded again, and summarises the trail (latest, best, change).
- **Comparison** (`lib/compare.ts`): finds the score of the last try at the same question. Never compares across questions.
- **Photo check** (`lib/image.ts`): checks a photo's type and size before it is attached. It accepts any `image/` type; the picker offers any image (default `image/*`), while the hint on screen says "PNG, JPG, or WEBP". Limit 8 MB.
- **Form schema and types** (`types/index.ts`): the form fields, the grading response, and the payloads.
- **Grading output schema** (`lib/schema.ts`): the fields the model must fill, in order.
- **Instructions** (`lib/prompts.ts`): the grading rules the model follows (score bands, how to write each field).
- **Server actions** (`webui/src/features/practice/grader/actions/evaluate.ts`):
  - `evaluateSubmissionAction`: grades the Performance Grader form.
  - `evaluateTheoreticalAnswerAction`: grades one answer from the theoretical question card.
  - Both call the same internal function, which checks the input and the photo, calls the model, and checks the output.
- **Saved draft hook**: `webui/src/features/learning/explainer/hooks/usePersistedForm.ts`.
- **Session storage**: `webui/src/features/sessions/`.

## Server and browser split

- **Browser**: the form, the photo choice (kept in memory only), the trail and the report. The trail and the grade are saved through the session.
- **Server**: the model call, the photo read, and the checks on the input and output. The server keeps nothing itself.
- **Why it matters**: the model key is read only on the server. The answer and photo leave the browser only when the person presses "Grade my answer" or "Regenerate".

## Request path

```text
Person presses "Grade my answer"
  → GraderWorkbench checks that the answer or a photo is present (client)
  → persisted form values and the photo are passed to evaluateSubmissionAction
  → gradeSubmission (server)
      → checks expected level (ExpectedLevelSchema)
      → checks there is an answer or an image
      → reads the photo (type and 8 MB check, base64)
      → getLlmForCurrentUser() (complex tier by default)
      → runStructured: one forced tool call "submit_grade", reasoning fields first, then score and verdict
      → zod check; one retry on failure
      → returns the grade with status "success"
  → GraderWorkbench builds the saved grade:
      graded_question, graded_answer (with "[photo: name]" added when a photo is attached),
      previous_score (from the last try on the same question),
      attempts (the trail, updated by nextTrail)
  → persisted.setResult saves the draft and the grade to the session
  → GraderReport shows the grade and the trail
```

```text
Person presses "Regenerate" on the report
  → same path as above, with the current form values
```

## Connections to other apps

- **Theoretical Questions**: its question card calls `evaluateTheoreticalAnswerAction` and shows the result with `GraderFeedback`. Its grades are kept in its own session record. See `../theoretical-questions/architecture.md`.
- **Testing Portal page** (`/practice/testing-portal`): renders the older `GraderPage.tsx` with the same key. Outside this app's route.

## AI and external calls

- **What runs on the server**: `evaluateSubmissionAction` and `evaluateTheoreticalAnswerAction`, calling the person's configured model (complex tier by default) at temperature 0.2.
- **What user data is sent**: the situation, the question or task, the objective, the expected level, the answer text, and the photo if one is attached. The photo is sent as it is; the server does no resizing.
- **What comes back**: the analysis, strengths (up to 10), weaknesses (up to 10), detailed feedback, the top fix, an improved answer, a score from 0 to 10, and whether the objective was met.
- **What the person sees on failure**:
  - No answer and no photo (server check): "Provide either an answer or an image to grade."; on the page: "Type your answer, or attach a photo of it below.".
  - Photo not an image: on the page, "That file is not an image. Choose a PNG, JPG, or WEBP image."; on the server, "File must be an image.".
  - Photo over 8 MB: on the page, "That image is over 8 MB, so it was not added. Choose a smaller image."; on the server, "The image is too large. Use an image under 8 MB.".
  - Model output rejected after one retry: the error message in a red alert under the button; the answer is kept.
  - Invalid expected level (server): "Invalid expected level".
  - No model profile or rate limit: the messages in README, Access.
- **On-screen note** under the button: "Your question, answer and any photo are sent to the AI model set for your account. The grade is AI-generated."
- **eu-compliance-review applies**: the answer text and any photo leave the device for an AI model, and the grades and answers are saved in the person's session.
