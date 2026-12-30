# 042 Language Quiz (/linguistic/language-tester)

Goal: a learner checks what they know at their level, sees why each answer is right, and knows what to do next (retry, or try a higher level). Partly achieved before: the quiz logic was solid, but the page ended at "Score: 3 / 5" and nothing said what to do next.

## What was wrong
- After a check there was no next step. The learner had to decide alone between retry and start over, and whether to move up a level.
- No sign of progress: each set replaced the last, so past scores were invisible.
- The empty state said what the test is but did not show one question, so the format was unknown before the first run.
- Phones: the form is long, and the example starts sit below it, under the Start button.

## What changed
- Next step after a check (`AssessmentQuiz.tsx`): a panel above the questions. At 4 of 5 or better it suggests the next CEFR level with a "Try B2 next" button and says "This is a suggestion from one short test, not a grade." Below that it says how many were missed and to read the explanations before retrying. At the top level (C2) it only praises.
- Past scores (`components/quiz/ScoreTrail.tsx`): a collapsed "Past scores (n tests, last 10)" list with level, score, a small bar and date. Clearing needs two taps. Checking the same set again replaces its row.
- Empty state (`LanguageTesterPage.tsx`): a labelled example question in English ("Example question, in English, to show the format") with the right answer marked and a one-line reason. Example starts stay.
- Pure logic (`lib/scores.ts`): score counting, next level, next step, saved-list parsing (drops damaged entries), upsert. Tests in `lib/scores.test.ts`.
- Adopted-design comment added at the top of `LanguageTesterPage.tsx`.
- Kept: all form fields, retry missed, start over, copy, download, regenerate, progress saved in the draft, the phone one-question view, and the saved draft format. Nothing removed or merged.
- Not touched: `TesterLayout`, `useTester`, `TesterParts` (shared with the FIB and Translation agents). The page no longer uses `TesterEmpty` for its empty state; it builds its own panel.

## Verified
- `npx tsc --noEmit -p .` from `webui/`: 0 errors.
- `scores.test.ts` with jiti and node:test: 8 of 8 pass.
- Playwright `linguistic-language-tester.spec.ts` against 127.0.0.1:8120, 1 worker: 7 of 7 pass (two new tests: the sample, and past scores with a seeded entry).
- QA screenshots (account qa042, fake stored data), 1366 and 390, light and dark: empty, answered mixed (3 of 5), answered all correct (5 of 5, "Try B2 next"). No sideways overflow. No console errors on the phone runs.
- Dark mode: checked the filled phone state and the empty desktop state.

## Not verified
- Real AI generation: QA has no model, so the test set was faked. The "Try B2 next" click starts a real run, which fails in QA. Only its display was checked.
- Keyboard walk-through and a screen reader pass.
- The empty state on phones is not visible: the existing layout hides the result panel below `lg`, so phone users see the example starts under the form only.
- Contrast was not measured. The open question from 001 about white on the primary green still applies.
- Dev-only warning, seen on 2 of 3 runs of the all-correct desktop case: "Can't perform a React state update on a component that hasn't mounted yet". It did not appear on the next run or on the mixed runs. I did not find its source; it may be from the QA sync or hot reload. Worth a check in a later run.

## Shared requests
None needed for this app.

## Open decisions for the owner
1. Past scores are stored in this browser (`usePersistedState`, the same way the drafts are stored), not on the account. That matches the other testers, but a shared computer would show the scores. Moving them to the server needs a new store and a server action.
2. Show the sample question on phones too (would need a change to the shared layout, or a place under the form). Not done.
3. "Try B2 next" moves the level up on suggestion alone. Keep it, or ask for confirmation first?

## Files
- webui/src/features/linguistic/language-tester/components/pages/LanguageTesterPage.tsx
- webui/src/features/linguistic/language-tester/components/quiz/AssessmentQuiz.tsx
- webui/src/features/linguistic/language-tester/components/quiz/ScoreTrail.tsx (new)
- webui/src/features/linguistic/language-tester/lib/scores.ts (new)
- webui/src/features/linguistic/language-tester/lib/scores.test.ts (new)
- test_setup/e2e/specs/linguistic-language-tester.spec.ts
