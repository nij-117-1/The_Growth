# 006 Maths track (/think/maths)

## Goal
Get better at everyday maths a few minutes at a time, and see that it is working. Before: partly achieved.

## What was wrong
- Ten equal cards showed no progress beyond a line of small text.
- A round ended with one sentence: no level change, no list of misses, no next step.
- Stopping or leaving the page lost the round.
- No help when stuck, other than guessing wrong.
- A decimal comma ("0,5") was read as 5.

## What changed
- Level map: three rungs per topic, "one more right to level up", the suggested topic outlined, the level rule stated.
- Next action in a side panel on desktop, on top on a phone.
- One-question view: progress strip, larger text, number keypad on phones (text keypad for fractions), data shown as bars.
- "Show me the first step" (not in the starting check). A right answer after it is practice and does not move the level.
- Fraction answers are shown as fractions.
- "Pause, finish later" and automatic resume after leaving or reloading. Kept in sessionStorage in this tab, keyed by user. "Stop without saving" still discards.
- End screen: score, level changes, missed questions with working, buttons for the next round.
- "0,5" now reads as a half; "1,200" still reads as 1200.
- Nothing was removed. Stored progress format is unchanged. No AI is used.

## Verified
- Spec `think-maths.spec.ts`: 8 of 8 pass (two new tests).
- Unit tests pass, including the new `round.test.ts`. Type check is clean for the maths folders.
- Screenshots at 1366 and 390: hint, wrong answer, paused, resumed, summary, save failure and retry (light and dark between them), starting check. No sideways overflow.

## Not verified
- A real phone keyboard, a screen reader, 200% zoom.
- `lib/store.test.ts` does not run with the plain jiti command (cannot find `server-only`). `store.ts` was not changed.
- Lint reports one `prefer-const` in the existing `progress.test.ts`; left as is.

## Shared requests
None.

## Open decision for the owner
Whether a hinted right answer should stay out of level changes (current choice) or count.
