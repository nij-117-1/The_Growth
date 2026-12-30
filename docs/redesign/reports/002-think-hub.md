# 002: Think hub and drills (`/think`, `/think/[drill]`)

## Goal
Get someone into a short practice set quickly, show how each of the four skills is going, and let them reach the other Think tools.

## What was wrong (seen in screenshots)
Partly achieved before. The hub was about twenty similar cards, with no sense of whether today was done. A drill's start button sat below the skill list and options. A finished set showed only a score, with nothing to learn from and no next step. The breadcrumb ended in "Details" and a second "← Think" link repeated it.

## What changed
- Hub: a Daily Mix panel (done-today state, 14 day practice strip, worked example for new users) beside a skill board with level ladders, latest answers and one "Suggested next". Other tools are a three column list.
- Drills: a mark per question, number keys to answer, and the start button above the options.
- End of set: level changes, "Go again", a suggested next drill, and "Look back at the ones you missed" with the question, your answer, the right answer and the reason.
- "No time limit" and "Timed mode" are now remembered on the device.
- Breadcrumb shows the drill name. The "← Think" link on the drill pages is removed; the breadcrumb does that job.
- The hub no longer uses the shared `AppHub` (Feel still does). `TrainerList.tsx` is replaced by `ThinkHub.tsx`. All tools are still linked.
- Stored data formats are unchanged. No model calls on these pages.

## Verified
- The seven think specs for these routes: 36 of 37 passed in one run; the one failure was an aborted page load, and `think-daily.spec.ts` then passed 5 of 5. Specs updated for the breadcrumb, plus one new test for number keys, missed review and done-today.
- Unit tests for the drill logic, store and new `lib/hub.ts` pass. Some need a `server-only` alias and a temporary data folder to run under jiti.
- Type check shows no errors in these folders.
- Screenshots at 1366 and 390, light and dark, empty and filled. No sideways overflow or console errors.

## Not verified
- The "could not be saved" alert and the unreadable practice log fallback were not triggered.
- No screen reader or real phone test. Contrast was judged by eye on theme tokens, not measured.
- Days are counted in the server's time zone, the same as the daily session page.

## Shared requests
None.

## Open decision for the owner
"Start today's mix" still opens the start panel first, so options can be chosen. It could start question 1 directly, saving a tap.
