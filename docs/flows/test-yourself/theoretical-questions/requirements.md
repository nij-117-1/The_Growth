# Theoretical Questions: requirements

Status meanings: **Built** (the code does it, read in source); **Partial**; **Not built**; **Unknown** (the code does not settle it). Nothing was run in a browser.

## Functional requirements

- **THEORETICAL-QUESTIONS-FR-01** (Built): The person can ask for 1 to 5 open-ended questions on a topic.
  - Acceptance: with a topic and a count of 2, the set has 2 questions, each with a question text, a focus area and evaluation criteria.
  - Source: `TheoreticalFormSchema` and `TheoreticalResponseSchema` in `webui/src/features/practice/testing-portal/types/index.ts`; `theoreticalOutput` in `lib/generation.ts`; `generateTheoreticalAction` in `actions/generateTheoretical.ts`.
- **THEORETICAL-QUESTIONS-FR-02** (Built): Required fields stop the request with a message.
  - Acceptance: an empty Topic shows "Topic is required" and no request is sent.
  - Source: `TheoreticalFormSchema`.
- **THEORETICAL-QUESTIONS-FR-03** (Built): The person can write an answer and grade it against the question's criteria.
  - Acceptance: "Grade my answer" shows a score out of 10 under the answer, with strengths, weaknesses, feedback, top fix and improved answer.
  - Source: `TheoreticalQuestionCard.tsx` (`gradeTool`); `evaluateTheoreticalAnswerAction` in `webui/src/features/practice/grader/actions/evaluate.ts`; `GraderFeedback.tsx`.
- **THEORETICAL-QUESTIONS-FR-04** (Built): Grading needs an answer or an image.
  - Acceptance: with both empty, "Write an answer or attach an image before grading." shows and no request is sent. The server also refuses: "Provide either an answer or an image to grade.".
  - Source: `TheoreticalQuestionCard.tsx`; `evaluate.ts` (`gradeSubmission`).
- **THEORETICAL-QUESTIONS-FR-05** (Built): An image of a handwritten answer or diagram can be graded with the text.
  - Acceptance: an image attached with an answer is sent to the grader; a non-image gives "File must be an image.".
  - Source: `TheoreticalQuestionCard.tsx` (`FileUploadField`); `evaluate.ts` (`readImage`).
- **THEORETICAL-QUESTIONS-FR-06** (Built): The person can ask for a model answer to any question.
  - Acceptance: "Show a model answer" shows the expert answer under the card, and it is kept after a refresh.
  - Source: `TheoreticalQuestionCard.tsx` (`aiTool`); `AnswerResult.tsx`; `usePersistedRecord.ts`.
- **THEORETICAL-QUESTIONS-FR-07** (Built): Progress across the set is shown.
  - Acceptance: the progress sentence reads "N of M graded · average X.X / 10" after grades; the bar fills with graded questions.
  - Source: `lib/theoretical-progress.ts` (`describeTheoreticalProgress`); `TheoreticalResult.tsx`.
- **THEORETICAL-QUESTIONS-FR-08** (Built): The person can jump to the next question that is not graded.
  - Acceptance: "Go to question N" opens the next question in step view, or scrolls to its card in list view.
  - Source: `TheoreticalResult.tsx` (`goTo`, `nextIndex`).
- **THEORETICAL-QUESTIONS-FR-09** (Built): Editing an answer clears its grade but keeps the model answer.
  - Acceptance: after a grade, typing in the answer box removes the grade line and feedback; the "Show a model answer" result stays.
  - Source: `TheoreticalQuestionCard.tsx` (`onSave({ answer, grade: undefined })`).
- **THEORETICAL-QUESTIONS-FR-10** (Built): "Generate more" adds questions and keeps answers already given.
  - Acceptance: after a set of 2, "Generate more" adds questions after them; the answers and grades on the first 2 remain.
  - Source: `TheoreticalForm.tsx` (append logic); `TheoreticalResult.tsx`.
- **THEORETICAL-QUESTIONS-FR-11** (Built): Questions already made are not repeated.
  - Acceptance: the last 5 lines of Past Questions are sent, and the prompt says not to repeat them.
  - Source: `lib/pastQuestions.ts` (`MAX_PAST_QUESTIONS = 5`); `THEORETICAL_INSTRUCTIONS` in `lib/generation.ts`.
- **THEORETICAL-QUESTIONS-FR-12** (Built): Answers and grades survive a refresh within a session.
  - Acceptance: answer and grade a question, reload; the answer and grade are still shown.
  - Source: `usePersistedRecord.ts`; `usePersistedForm.ts`; `webui/src/features/sessions/lib/session-repo.ts`.
- **THEORETICAL-QUESTIONS-FR-13** (Built): The set can be copied or downloaded.
  - Acceptance: "Copy" includes each question with "**Focus:**" and "**Criteria:**"; "Download" saves `theoretical-questions.md`.
  - Source: `TheoreticalResult.tsx` (`getText`); `ResultActions.tsx`.
- **THEORETICAL-QUESTIONS-FR-14** (Built): Output is labelled AI-generated and the data sent is stated.
  - Acceptance: "AI-generated. Check important facts before you rely on them." shows with the set; "Grading sends the question and your answer or image to an AI model. Leave out personal information." shows above grade and model answer.
  - Source: `AiNotice.tsx`; `TheoreticalQuestionCard.tsx` (`AiDataNote`).
- **THEORETICAL-QUESTIONS-FR-15** (Built): Stop waiting is available for grading and for model answers, and focus returns to the button that started the run.
  - Acceptance: "Stop waiting" appears beside "Grading…" and "Writing model answer…"; after stopping, focus moves to the start button.
  - Source: `TheoreticalQuestionCard.tsx` (`stopGrading`, `stopAI`, `gradeButton`, `aiButton`).

## Non-functional requirements

- **THEORETICAL-QUESTIONS-NFR-01** (Built): Touch targets are at least 44 pixels on phones, tablets and landscape phones.
  - Source: `TheoreticalQuestionCard.tsx` (`h-11`, `min-h-11`); `layout.tsx` (`TOUCH_SIZES`).
- **THEORETICAL-QUESTIONS-NFR-02** (Built): Field text is 16 pixels on phones and tablets.
  - Source: `layout.tsx`.
- **THEORETICAL-QUESTIONS-NFR-03** (Built): Score and progress changes are announced.
  - Acceptance: the progress sentence is `aria-live="polite"`; the score line is a hidden `role="status"`; errors use `role="alert"`.
  - Source: `TheoreticalResult.tsx`; `TheoreticalQuestionCard.tsx`.
- **THEORETICAL-QUESTIONS-NFR-04** (Built): The model key and the model calls stay on the server.
  - Source: `lib/generation.ts` and `webui/src/features/practice/grader/actions/evaluate.ts` (both `"server-only"` or `"use server"`).
- **THEORETICAL-QUESTIONS-NFR-05** (Built): Images are not saved between visits; the image is kept in memory until the page changes.
  - Acceptance: after a reload the image field is empty. Checked by reading the code only; not run.
  - Source: `TheoreticalQuestionCard.tsx` (hint text and `file` state).
- **THEORETICAL-QUESTIONS-NFR-06** (Unknown): Retention of answers and grades. Kept until deleted; no time limit was found.
  - Source: `session-repo.ts`.
- **THEORETICAL-QUESTIONS-NFR-07** (Unknown): Language. All on-screen text is English in the source; no setting for other languages was found.
