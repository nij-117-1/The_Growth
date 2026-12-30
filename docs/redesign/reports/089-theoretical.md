# 089 Theoretical /test-yourself/theoretical

## Goal
Practise explaining your thinking: generate scenario questions on a topic, answer in your own words, get a grade and what to improve. Users: people preparing for interviews or exams who want to work through a set without losing progress.

Is the page achieving it? Partly. The picker and form were clean after the foundation work. Gaps: a first run needed typing a topic; the empty result was text only; after a grade there was no clear next step; nothing showed how far through a set the person was.

## What was wrong
- No example topic: a first visit needed a typed topic before anything happened.
- Empty result described an example in one sentence, with no look at a real question.
- Results gave no overall progress (how many graded, average score).
- After grading, the person had to find the question chips or Next button to continue.
- Slider badge read "2 questions" and wrapped onto two lines.

## What changed
- Form: "Try:" chips (Microservices, Incident response, Database indexing) fill the Topic field in one tap. They stay disabled-looking while a run is in progress (aria-disabled, focus kept).
- Empty result: a sample question, labelled "sample, not generated", with its focus and what a strong answer covers.
- Result: a progress strip ("2 of 5 graded · average 7.5 / 10", a bar, and "Go to question N" for the next ungraded question). In list view the button scrolls to the card.
- Card: "Next question" after a grade in the one-by-one view (hidden on the last question).
- Slider badge shows just the number; the label already says what is counted.
- New pure logic: `lib/theoretical-progress.ts` (summary and text) with `lib/theoretical-progress.test.ts` (7 tests, node:test, all pass).
- Adopted-design comment added above `TheoreticalForm`.
- Unchanged: props, saved formats (same storage keys and shapes), server actions, AI calls, the Generate more flow, the Hint, grading and model-answer features.

Note: `TheoreticalForm` is also used by the Practice Testing Portal page (`TestingPortalPage`), so the chips, example card and progress strip also appear there.

## What I verified
- `node:test` run of `theoretical-progress.test.ts`: 7 of 7 pass.
- `npx tsc --noEmit -p .` from webui: 0 errors (whole project at the time of the run).
- Playwright `test-yourself-theoretical.spec.ts` on the QA server: 8 of 8 pass. Two new tests: chip fills Topic; empty result shows the sample. Existing tests kept.
- Screenshots (qa089, fake saved set of 3 questions, one graded and one answered):
  - Desktop 1366 light and dark: progress strip, Next question, example card and chips look right. No sideways scroll.
  - Phone 390 light: progress strip, full-width "Go to question 2" and "Next question", step bar. No sideways scroll.
  - Phone 390 dark: filled result looks right. Form at 1366 dark (empty state, chips): looks right.
  - Not screenshotted: the phone empty form in dark mode, and the list view.
- Console: no page errors on the form or the filled result. (An earlier run crashed in `GraderFeedback` because my fake grade lacked required fields. That was my seed data, not the app.)

## What I did not verify
- Real model output: the QA server has dummy keys, so generation, "Generate more", grading and model answers were not run for real. The error state for a failed generation was not re-checked.
- Keyboard walk-through and screen reader announcements for the progress strip (it uses aria-live="polite").
- List view "Go to question" scroll (code only).
- Phone header title truncation ("Test yourself · …") and the chip row wrapping to three lines on a 390 phone. Both are visible but I did not change them.
- Contrast of the progress bar colours (uses existing success tokens; not measured).

## Shared requests
- `SliderField` (`learning/explainer/components/fields`): the value badge wraps two-word labels. I worked around it by passing a shorter `formatValue`. A shared fix would make this unnecessary.
- `PageHeader` / navbar title on phones truncates long app titles. Shared, not touched.

## Open decision for the owner
- Whether the example topics and the sample question should be per-skill, or kept generic as they are now.

## Files
- webui/src/features/practice/testing-portal/components/forms/TheoreticalForm.tsx
- webui/src/features/practice/testing-portal/components/results/TheoreticalResult.tsx
- webui/src/features/practice/testing-portal/components/results/TheoreticalQuestionCard.tsx
- webui/src/features/practice/testing-portal/lib/theoretical-progress.ts (new)
- webui/src/features/practice/testing-portal/lib/theoretical-progress.test.ts (new)
- test_setup/e2e/specs/test-yourself-theoretical.spec.ts (two tests added)
