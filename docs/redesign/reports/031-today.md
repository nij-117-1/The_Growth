# 031 Daily Language Lesson (/linguistic/today)

Goal: a learner with about ten minutes gets one review, one set of phrases for a place, and a short scene, and can see what they have covered. Judged against that goal, today's page is Partly there. It is clear what to do, but the start screen is a numbered text list with no sense of progress, the session shows only "Step 2 of 3", and the loading and error states are a button label and a bare red line.

## What was wrong
- The start screen was a plain numbered list. It did not show what each step holds, or how many places the learner has covered.
- During a session the learner could not see which steps were done or skipped.
- Loading only changed the button text. Errors were a plain line of text.
- The title was a bare h1, not the shared PageHeader.
- Nothing said, before the button, that the phrases and scene answers go to the AI model.

## What changed
- One track of three stations (Review, Learn, Use) with status (First, Then, Last; Now, Done, Skipped, Next). On the start screen each station says what it holds: the real due-word count, the next place with its "can do" line, and the scene. During a session the track is a compact single row.
- "Places covered: N of 12" with a bar. It counts practised places from the saved practice data. No new store.
- Learn and Use use the shared LoadingState (naming the place) and ErrorState with Try again. A failed scene answer keeps the text the learner typed.
- The title uses PageHeader. The column is wider (max-w-3xl) so the track fits on desktop.
- The start card states what goes to the model, and that session progress stays in this browser.
- New pure helpers in `lib/session.ts`: `stepOutcomes` and `placesCovered`, with tests.
- `// Adopted design` comment added at the top of `TodaySession.tsx`.
- Unchanged: stored data formats, server actions, the review round (ReviewRound, owned by words), wrap-up, say-it-back.
- The e2e spec was updated to the new start-screen text.

## Verified
- `node:test`: `session.test.ts` 7 of 7 pass; `session-rules.test.ts` 8 of 8 pass.
- Type check: no errors in my folders. The full run shows 3 errors in `features/linguistic/everyday/lib/progress.test.ts` (another agent's folder).
- Screenshots as qa031 at 1366 and 390, light and dark: start screen with no due words and with three due words, and two places covered. No sideways overflow, no console errors.
- Walk-through: review, learn error, scene error and done at 1366. At 390 the review was skipped, because the desktop run had already used the due words; learn error, scene error and done were checked. Done/Skipped outcomes shown correctly.
- Playwright `linguistic-today.spec.ts`: 5 of 5 pass on rerun. The first run failed 2 tests at setup, because the e2e account's pair save had not finished. Not reproduced on rerun.

## Not verified
- Real AI output. QA model keys are dummy, so learn and scene show the error state only. Filled lesson and scene transcripts were not seen on screen.
- Screen reader, keyboard walk-through, and contrast measured (the white-on-green question from 001 still applies).
- Recording (say it back) and the done-step save-failure path were not exercised.
- Lint was not run.

## QA data
- qa031: language pair set through the UI. Words and practice seeded in `/tmp/opencode/qa/data/user-data/qa031/` (linguistic-words.json, linguistic-memory.json). Nothing outside qa031 was touched.

## Shared requests
None.

## Open decisions for the owner
- Progress is "places covered" only. A per-day history or streak would need a new record, and the memory store is shared with other linguistic tools, so I did not add one.
- Adopted design differs from house style on purpose: a station track instead of a numbered list. It is recorded in the comment in `TodaySession.tsx`.
