# 086 MCQs (/test-yourself/mcq)

Goal: a person generates a multiple-choice set on a topic, answers it, sees why each answer is right, and sees which gaps to close next.

Today's page: partly achieves it. Generate, answer, and the explanations work. It did not show which misses were confident mistakes, and one-by-one mode was mouse-only.

## What was wrong
- At 1366x768 the pinned one-by-one bar covered options C and D on first view.
- A lucky guess and a confident mistake looked the same in the score.
- The one-by-one view had no keyboard path.

## What changed
- "How sure were you?" (Guessed, Fairly sure, Sure) appears after each reveal. It is optional. It is saved per question in the existing answers record (new optional field, older data loads as before).
- When a set is finished and any wrong answer was marked Sure, the summary says so and offers "Re-read question N", which opens the first one.
- One-by-one: A to D answer the current question, left and right arrows move. Keys are ignored while typing in a field. A hint shows at 1024px and up.
- Desktop: the step bar sits under the question (`lg:[&>nav]:static` in McqQuiz). Phones keep it pinned for thumbs.
- Pure logic in new `lib/quiz-progress.ts` (summary, confidence options) and `lib/quiz-keys.ts` (key mapping), each with a `*.test.ts`.
- `McqForm.tsx` has the Adopted design comment (comment only, no logic change).
- Changed files: McqQuiz.tsx, McqQuestionCard.tsx, McqForm.tsx (comment). New: the two libs and their tests. Nothing outside this app's files.

## Verified
- node:test: quiz-progress 7 of 7 pass, quiz-keys 4 of 4 pass.
- `tsc --noEmit`: no errors in testing-portal or test-yourself. One full run showed 5 errors in `gym/feel/lib/record.test.ts` (another agent's file).
- Playwright `test-yourself-mcq.spec.ts` (unchanged): 5 of 5 pass on 127.0.0.1:8120.
- Browser checks on seeded qa086 data: typing "a" in Topic does not answer; D answers Q3; arrows move; an answered question ignores keys; "Sure" sets aria-pressed; "Re-read" jumps; "Try again" clears answer and confidence; List view shows confidence rows only on revealed questions.
- Screenshots: desktop and phone, light and dark, filled and finished sets. Empty state on desktop. Error state (dummy keys): plain message, topic kept. No sideways overflow, no console errors.
- qa086 session file restored to its original empty state after testing.

## Not verified
- A successful generate and "Generate more" (no model in QA).
- Screen reader, full keyboard walk-through, tablet widths.
- Contrast of the new pressed state (primary text on a primary tint) is not measured.
- The phone result still stacks copy, download, view toggle and reset above the first question. I did not change that.
- The spec is not extended: its checks cannot reach a generated set without a model.

## Shared requests
- StepNavigator is also used by the Theoretical result. On phones it covers content, and at 768px tall on desktop it covers options. The same `lg:` fix as McqQuiz would help there, or the component could take a sticky prop.
- Primary green under white text (already open in the foundation report).

## Open decisions for the owner
- Make the confidence question required before reveal? It is optional now, to keep taps low.
- Desktop step bar: un-pinned now (under the question). Say if you want it pinned again.
