# 093 Solve an MCQ (/test-yourself/solve-mcq)

Status: done, with the open items below.

## Goal
A student pastes a multiple-choice question, optionally guesses, and gets the correct option with the reasoning. Success: a fast answer, and the guess turns the answer into a check on the student.

Today's page achieves it: Partly. The solve works, but the guess sits below four option fields (on desktop it is under the fold), the examples and empty state are on the result page (so phones never showed them to a new user), and a finished answer led nowhere.

## What was wrong
- Guess was a separate section after the options, easy to miss.
- On phones the example questions lived on the result page, which the form page never shows, so a first-time phone user saw no examples.
- After a solve, the options gave no sign of which one was right or which one the student picked.
- No next step after a result; the student had to clear the form by hand.

## What changed
- Guess moved onto each option row: a letter button (pressed state, 44px on phones) next to the option field. The separate guess section is gone.
- "Start with an example" card now sits on the form page while the question is empty (both widths).
- After a solve, each option row shows a check (correct option) or a cross (the student's wrong pick), with screen-reader text.
- Result panel gets "Next question": the first press asks for confirmation, the second clears question, options and guess (two-tap pattern).
- Empty result text now tells the user to fill in the form and press Solve.
- New `lib/option-marks.ts` (pure) with `lib/option-marks.test.ts` (4 tests, all pass with node:test).
- New `components/forms/SolverOptionRow.tsx`.
- Adopted-design comment at the top of `SolverForm.tsx`.
- Unchanged: stored data format, server action, schema, the screenshot and context options, the paste-to-split, add and remove options.

## Verified
- Screenshots (QA account qa093): desktop 1366 and phone 390, light and dark, empty form, error state, solved state, and the two-tap next step. No sideways scrolling. Console errors: none.
- Error state: plain message, question and guess kept (the QA server has dummy model keys, so this is the real failure path).
- Success state: a faked solve response (route interception in Playwright, QA only). Marks, wrong-pick line, and next step looked right at 1366 and 390, and in dark mode.
- Two-tap next: first press shows "Clear and start new", second press clears the question and shows "No analysis yet".
- Existing spec `test-yourself-solve-mcq.spec.ts`: 6 of 6 passed, unchanged.
- Type check: `tsc --noEmit` shows errors only in `practice/martial-arts/components/TechniquePath.tsx` (another agent's file, a JSX syntax error). Because that stops semantic checks, I type-checked this app's folders with a scratch config that excludes nothing from my folders: no errors.

## Not verified
- A real model solve (QA has dummy keys); the success screens used a faked response.
- Keyboard walk-through and a screen reader pass.
- Long questions (2000 characters) and 6 options on a phone.
- Reduced-motion behaviour (no new motion added).

## Known limits
- Option marks come from the last result. If the student edits an option after solving, the marks stay until the next solve. The solve result does not store the options it was run on.
- On phones, "Next question" leads to the result page, which then shows the empty state. The student taps "New query" to reach the form.
- Session history of past answers is the existing session list; no score tally was added.

## Shared requests
- `FormActions` (shared): on desktop, the error banner sits inside the sticky submit bar and covers the field above it (seen with the error state at 1366, it hides option C). A fix there would help every form. Not changed here.

## Open decisions for the owner
- Whether marks should clear when the options are edited after a solve (needs the result to store the options it was run on, a small additive change to the stored format).
- Whether "Next question" should go straight to the form on phones (needs a phase control in `ExplainerPageShell`, which is shared).
