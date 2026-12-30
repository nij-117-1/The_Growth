# 032 My Words (/linguistic/words)

Status: done. Adopted design (see the comment at the top of `MyWordsPage.tsx`).

## Goal
Bring back each saved word just before the learner is likely to forget it. The person should see what is due now, when the next word comes back, and get through a round in a few taps.

Is today's page achieving it? Partly. The review works, but the list is flat, the empty states give no example, and the end of a round gives no next step.

## What was wrong (seen in QA at 1366 and 390, light and dark)
- The unchosen and empty states were one line with no example of a saved word.
- The list did not show which words were due, when the next one came back, or how far each had got. "3 well known" was unexplained.
- A finished round said only "Back to my words", with no time for the next word.
- Rows showed no reading, and the review card did not say where a word came from.
- The title was a hand-written h1, not the shared `PageHeader`.

## What changed
- Desktop: a review panel (ready count, Review button, coming up, well known) beside the list. On phones it stacks, with the Review button first.
- Order: words ready now (most overdue first), then the soonest later review.
- Each row: "Due now" or "in 2 h", five memory-stage dots, source, reading.
- Round: source line, a "say it first" hint, "Saving your answer…" status, and a done screen with what is still ready, "Review N more", and when the next word comes back.
- Empty states: an explainer when no pair is chosen; a real example when no words are saved.
- New `lib/schedule.ts` (pure: wait labels, counts, list order, stage) with `schedule.test.ts`.
- Spec: one assertion added for the unchosen explainer.
- Kept: search, Listen, remove with Undo, Show more, the review schedule and stored data format. Nothing removed.

## Verified
- `npx tsc --noEmit -p .` from `webui/`: 0 errors project-wide.
- `schedule.test.ts` 8 of 8; `words.test.ts` 25 of 25 (both with `node:test`).
- Playwright `linguistic-words.spec.ts`: 3 of 3 against 127.0.0.1:8120.
- Screenshots at 1366 and 390, light and dark: unchosen, chosen with no words, nothing due, list, review round (start, revealed, done). No sideways overflow, no console errors.
- The review round used the real `answerWordAction` on the QA account (qa032, fake data).

## Not verified
- Keyboard walk-through and screen reader. Focus rings come from the shared Button and Input.
- Remove and Undo were not clicked. Search with no match was not clicked.
- Contrast was not measured. Reduced motion: nothing new animates.
- A damaged per-user data file would still throw in `readUserData` (pre-existing, not changed).
- Real user data was not touched. qa032 has seeded fake words and a Japanese pair in `/tmp/opencode/qa/data/user-data/qa032`.

## Shared requests
- `ReviewRound` is also used by `linguistic/today` (`TodaySession.tsx`). I kept its props working: the new `progress` prop is optional, so Today keeps its original done screen. Today's round does now show the source line, the hint and the "Saving" status. Worth a look in Today.
- `ToolLanguagePair`'s "Change" button has no visible border in dark mode. Shared component, not changed.
- Primary green contrast: still the open decision from 001-foundation.

## Open decisions for the owner
- "Well known" means box 3 or higher (three correct on-time recalls in a row). I kept the old threshold; say if you want a different one.
- The desktop review panel is a side column. A full-width version is a quick change if you prefer it.
