# 008 Codebreaker (/think/codes)

## Goal
Practise spotting which classic code hides a message, decoding it and seeing progress. Before: partly achieved.

## What was wrong
- Decoding by hand had no work area; symbol codes meant transcribing in your head or elsewhere.
- The two sibling links ran together on desktop.
- A new case silently threw away typed work.
- After solving, the next case meant scrolling back to the top.
- The record was a plain list, and the level rule was not shown.

## What changed
- Worksheet: a letter box under every symbol; one letter fills every copy, with a live reading and "Use as my answer". It marks and guesses nothing. No sheet for first-letter messages (several lines).
- The empty state is a worksheet example you can try (not recorded).
- Methods are one-tap radio chips instead of a dropdown.
- "Next case" button in the result; the result scrolls into view; level changes are announced.
- Replacing a case with unfinished work needs a second press.
- "Your codebook" replaces the record list: all seven codes by level, and what moves you up or down.
- Sibling links are two small cards. Errors and loading show next to the buttons used.
- AI notes now also name the random number and the chosen method that are sent.
- Nothing removed. Stored progress format unchanged; the browser draft gains optional `filled` and `moved` fields.

## Verified (QA account qa008)
- `think-codes.spec.ts`, updated with two new tests: 9 of 9 pass.
- Node tests worksheet (new), rules, codes, states, cases pass. Type check and eslint on the feature: no errors.
- Screenshots at 1366 and 390, light and dark: empty, working, solution, AI-failure fallback. Solved and level-up at 390 light. No sideways overflow or console errors.
- Draft kept after reload.

## Not verified
- A real AI case and AI debrief (dummy keys); only the error paths ran.
- `lib/store.test.ts` does not run with the documented command (cannot find `server-only`); `store.ts` was not changed.
- No screen reader or real phone keyboard check.

## Shared requests
None.

## Open decision
The worksheet works on every case except first-letter ones. If level 1 and 2 should feel harder, it could be limited to symbol codes.
