# Performance Grader: requirements

Status meanings: **Built** (the code does it, read in source); **Partial**; **Not built**; **Unknown** (the code does not settle it). Nothing was run in a browser.

## Functional requirements

- **PERFORMANCE-GRADER-FR-01** (Built): The person can grade a written answer to a question.
  - Acceptance: with a question and an answer, "Grade my answer" shows a score with one decimal and "/ 10", a band word, and the objective badge.
  - Source: `GraderWorkbench.tsx`; `GraderReport.tsx` (`scoreBand`, objective pill); `evaluateSubmissionAction` in `webui/src/features/practice/grader/actions/evaluate.ts`; `GraderFormSchema` in `types/index.ts`.
- **PERFORMANCE-GRADER-FR-02** (Built): The grade names the one fix to make first, with strengths, weaknesses, how to improve and a stronger answer.
  - Acceptance: the report shows "Fix this first", "Strengths", "Weaknesses", "How to improve", and "Compare with a stronger answer (AI-written)" when each is present.
  - Source: `GraderReport.tsx`; `gradingOutput` in `lib/schema.ts`; `GRADER_INSTRUCTIONS` in `lib/prompts.ts`.
- **PERFORMANCE-GRADER-FR-03** (Built): A photo of a handwritten answer or diagram can be graded.
  - Acceptance: with a photo and no typed answer, "Grade my answer" is accepted; the grade is saved with "[photo: file name]" in the answer.
  - Source: `GraderWorkbench.tsx` (`onSuccess`, photo handling); `evaluate.ts` (`readImage`).
- **PERFORMANCE-GRADER-FR-04** (Built): Empty answers are refused with a message.
  - Acceptance: with no typed answer and no photo, "Type your answer, or attach a photo of it below." shows and no request is sent.
  - Source: `GraderWorkbench.tsx` (`grade` handler).
- **PERFORMANCE-GRADER-FR-05** (Built): Photos are checked before they are added.
  - Acceptance: a non-image gives "That file is not an image. Choose a PNG, JPG, or WEBP image."; a file over 8 MB gives "That image is over 8 MB, so it was not added. Choose a smaller image.".
  - Source: `lib/image.ts` (`imageProblem`); `evaluate.ts` (server limit).
- **PERFORMANCE-GRADER-FR-06** (Built): Tries on the same question are kept as a trail of up to six scores, and the report says whether the latest try is better or worse.
  - Acceptance: after two grades of the same question, the trail shows two bars and "up X.X on the last try" or "down X.X on the last try".
  - Source: `lib/attempts.ts` (`nextTrail`, `summarizeTrail`, `MAX_TRAIL = 6`); `GraderReport.tsx`.
- **PERFORMANCE-GRADER-FR-07** (Built): Regrading the same answer replaces its point, not adds one.
  - Acceptance: regenerating with an unchanged answer keeps the trail length the same.
  - Source: `lib/attempts.ts` (`sameAnswer`).
- **PERFORMANCE-GRADER-FR-08** (Built): A grade is compared only with a try on the same question.
  - Acceptance: changing the question text removes the "up" or "down" note for the new question.
  - Source: `lib/compare.ts` (`previousScoreFor`); `lib/attempts.ts` (`trailFor`).
- **PERFORMANCE-GRADER-FR-09** (Built): A grade can be regenerated, copied or downloaded.
  - Acceptance: "Regenerate" grades again with current inputs; "Copy" and "Download" (`grade.md`) include the score and the sections.
  - Source: `GraderReport.tsx` (`ResultActions`, `getText`).
- **PERFORMANCE-GRADER-FR-10** (Built): The grade is labelled AI-generated, and the data sent is stated.
  - Acceptance: "AI-generated. Check the grade before you rely on it." shows under the report; the note "Your question, answer and any photo are sent to the AI model set for your account. The grade is AI-generated." shows above the button.
  - Source: `GraderReport.tsx`; `GraderWorkbench.tsx` (`FormActions` note).
- **PERFORMANCE-GRADER-FR-11** (Built): A new person sees an example before grading.
  - Acceptance: with an empty form, "Fill in an example" fills the fields, and the empty result shows "No grade yet" with a made-up example.
  - Source: `GraderWorkbench.tsx`; `GraderExample` in `GraderReport.tsx`.
- **PERFORMANCE-GRADER-FR-12** (Built): Inputs and the grade survive a refresh within a session.
  - Acceptance: grade an answer, reload; the form and the report are still shown.
  - Source: `usePersistedForm.ts`; `webui/src/features/sessions/lib/session-repo.ts`.
- **PERFORMANCE-GRADER-FR-13** (Built): The person can stop waiting for a grade.
  - Acceptance: "Stop waiting" shows during grading, and a notice says the server may still finish and nothing new is shown.
  - Source: `GraderWorkbench.tsx` (`onStop`); `ExplainerPageShell.tsx` (`STOP_NOTICE`).
- **PERFORMANCE-GRADER-FR-14** (Built): Grading is rate limited per person.
  - Acceptance: above 30 AI calls a minute (default), "You have made many AI requests in a short time. Wait a minute and try again." shows.
  - Source: `webui/src/features/ai/lib/llm.ts` (`AiRateLimitError`).

## Non-functional requirements

- **PERFORMANCE-GRADER-NFR-01** (Built): Touch targets are at least 44 pixels on phones, tablets and landscape phones.
  - Source: `GraderWorkbench.tsx` (`h-11` on the example button, `md:max-lg:h-11` on the goal and situation fields); `layout.tsx` (`TOUCH_SIZES`).
- **PERFORMANCE-GRADER-NFR-02** (Built): Field text is 16 pixels on phones and tablets.
  - Source: `GraderWorkbench.tsx` (`md:max-lg:text-base`); `layout.tsx`.
- **PERFORMANCE-GRADER-NFR-03** (Built): The model key and the model call stay on the server.
  - Source: `evaluate.ts` (`"use server"`, `getLlmForCurrentUser`).
- **PERFORMANCE-GRADER-NFR-04** (Built): The band is shown as a word as well as a colour.
  - Acceptance: "Solid", "Partly right" or "Needs work" appears beside the score.
  - Source: `GraderReport.tsx` (`scoreBand`).
- **PERFORMANCE-GRADER-NFR-05** (Partial): Retention. Kept until deleted, and up to 100 sessions per tool. No time limit was found (Unknown).
  - Source: `session-repo.ts`.
- **PERFORMANCE-GRADER-NFR-06** (Unknown): Two screens share the draft key (`practice.grader.v1`) but it was not traced whether they share stored data.
  - Source: `GraderWorkbench.tsx` (`STORAGE_KEY`); `GraderPage.tsx`; `TestingPortalPage.tsx`.
- **PERFORMANCE-GRADER-NFR-07** (Unknown): Language. All on-screen text is English in the source; no setting for other languages was found.
