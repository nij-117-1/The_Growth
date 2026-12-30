# 087 Performance Grader (/test-yourself/grader)

Goal: a person submits a question and their answer, gets a fair score, the one thing to fix first, and a stronger answer to compare with, then sees whether their tries are improving.

Is today's page achieving it? Partly. The grade and the fix-first are clear. Progress only compared the last try with the new one. The empty state was one sentence. The mid-score band was shown by an amber literal colour alone.

## What was wrong
- No view of progress across tries; the "up or down" note only compared with the last try.
- Empty state was text only; a person could not see what a grade looks like.
- Score band was colour only (no word), and mid-band used hard-coded amber.
- The stronger answer was not labelled as AI-written next to the user's own text.

## What changed
- New `lib/attempts.ts`: a trail of scores per question (max 6). Regrading the same answer replaces its point; a photo counts as part of the answer. Old drafts read as one attempt.
- New `components/results/GraderReport.tsx`: score with band word, "Your tries on this question" bars with best and change, fix first, strengths and weaknesses, how to improve, stronger answer (labelled AI-written), full analysis, copy, download, regenerate. Theme tokens only.
- New `GraderExample` empty state: a made-up example grade, labelled as such.
- New `components/pages/GraderWorkbench.tsx`: the form, with the same storage key, fields, grading action and error handling as `GraderPage`. Carries the `Adopted design` comment.
- `app/.../test-yourself/grader/page.tsx` now renders `GraderWorkbench`.
- Spec: the empty-state test also checks the made-up example line.
- Stored format: two optional fields added to the saved grade (`graded_answer`, `attempts`). Older drafts still load.
- Unchanged on purpose: `GraderPage`, `GraderFeedback` (shared, see below), `evaluate.ts`, the schema and prompts.

## Verified
- `npx tsc --noEmit -p .` in webui: exit 0, no errors anywhere.
- `attempts.test.ts` with node:test: 11 of 11 pass (trail, same-answer regrade, question change, old drafts, cap, bad data, summary).
- Screenshots (QA account qa087), light and dark, 1366 and 390: empty state, error state (typed answer kept, plain message), filled state with a seeded grade. No sideways overflow, no page errors.
- Playwright `test-yourself-grader.spec.ts`: 6 of 6 pass on the third run. The first two runs failed at sign-in on the QA server (the same flake as 001), not in the grader.

## Not verified
- Real model output and the photo path: QA has no model, so the filled state uses seeded data written into qa087's grader session.
- The trail with a regrade of the same answer in the UI (the logic is unit-tested only).
- Keyboard walk-through, screen reader, measured contrast for the score tones.
- The Testing Portal's Grader tab (it still uses the old `GraderPage`).
- During a phone run, the dev server logged a parse error in `features/practice/martial-arts/components/TechniquePath.tsx`. That is another agent's file; I did not touch it.

## Shared requests
- `GraderPage` is also rendered by `features/practice/testing-portal/components/pages/TestingPortalPage.tsx`, and `GraderFeedback` by `TheoreticalQuestionCard.tsx`. Both are unchanged. Ask the owner or the testing-portal agent whether they should switch to `GraderWorkbench` and `GraderReport`.
- The primary green with white text (open decision from 001) applies to the Grade button here too.

## Open decision for the owner
- Should the Testing Portal's Grader tab use the new workbench, so the two screens match?
