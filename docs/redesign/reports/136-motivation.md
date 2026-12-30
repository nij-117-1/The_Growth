# 136 Motivation (/personal/motivation)

Status: partial. The page changes are done and checked on screen and by type check. The Motivation specs have 12 failures, mostly sign-in on the QA server (see Verified).

## Goal
One page for two things: a short quote for how you feel right now, with one small step, and three journaling questions for a mood, answered in the same place. The person should get a useful result in one or two taps and keep what helped.

## Is it achieving it
Partly. Seen on 1366 and 390 wide, light and dark.
- The tabs, moods, and the "Get my quote" button are clear, and the result shows an AI label and what goes to the model.
- The empty states said what to do but not what the result looks like.
- A quote result had copy, download, and regenerate, but no save, so good lines could not be kept in Notes (reflections could).
- On desktop at 1366 x 768 the form column scrolls, and the sticky submit bar covers the bottom of the open "More options" group (see Shared requests).

## What was wrong
- No example in either empty state; the first visit explained the tool only in general words.
- No next action from a quote result beyond copy, download, and regenerate.

## What changed
- Quote and Reflect empty states use the shared `EmptyState` with a real example of the result (the copy says the AI writes it).
- Quote result has "Save to notes" (the same note action reflections use). It saves a dated note in Notes.
- `MotivationPortalPage.tsx` has the `Adopted design` comment. Differs on purpose: an example in each empty state and quotes saved to Notes.
- Specs: `personal-motivation-quote.spec.ts` and `personal-motivation-tool-quote.spec.ts` now match the new empty-state sentence. No other spec changes.
- Unchanged: the mood chips still only fill the box (the spec says they must not send anything), the data formats, both tabs, history, favourites, clear confirm, and the redirects from the old quote and reflect routes.

## Ideas considered, not built
- One tap on a mood runs the quote. Quick, but it sends the feeling to the AI without the press the page now describes. The existing spec also expects a tap to only fill. Owner decision.
- Reflection answers saved to the account, not only this browser. Changes storage and privacy; the page says they stay in the browser today. Owner decision.

## Verified
- `npx tsc --noEmit -p .` in `webui/`: zero errors (whole project at the time of the run).
- Screenshots (qa136): Quote and Reflect, 1366 and 390, light; Quote 1366 and 390 dark; Reflect 1366 dark. Sideways overflow 0 on every shot. No console errors on the Quote views.
- Filled states: fake saved quote and reflection (browser storage only). The quote result shows Save to notes; the reflection answers and copy buttons render.
- Save to notes on qa136: button changed to "Saved to Notes", and the notice said the note was saved as "Motivational quote 2026-12-30.md".
- Playwright, five Motivation specs (33 tests) against `http://127.0.0.1:8120`, one worker: 21 passed, 12 failed. Eleven failures are the sign-in step: the spec account (e2e258) was sent back to `/login` before the page loaded. One is a 60-second timeout on a reload. None of the failing assertions is about the new copy or the Save button. The QA server's sign-in is the likely cause, but this is not confirmed. Rerun once the QA sign-in is stable before relying on these specs.

## Not verified
- Real AI output (no model in QA). The success layout uses fake stored results.
- Quote API source results; keyboard walk-through; screen reader; contrast was not measured.
- Dark Reflect at 390 wide: the Next.js error overlay from another app's build error (`features/utilities/charts/components/pages/ChartsPage.tsx`, line 357) covers the page in QA. Re-check once it is fixed.
- Phone Quote result: the sticky submit bar shows over the form in the full-page screenshot. Could be a screenshot artifact; not confirmed in a live scroll.
- QA session for qa136 expired once during the run; re-signed in with `shot.mjs`.

## Shared requests
1. `ExplainerPageShell` (desktop, classic layout): with "More options" open at 1366 x 768 the form column scrolls and the sticky submit bar covers the last field. Please check the form's max height or the bar's position.
2. `ExplainerPageShell` (phone): confirm the sticky "Get my quote" bar does not cover fields when scrolled.

## Open decisions for the owner
- One-tap mood runs the quote (see above).
- Save reflection answers to the account.
- Primary green and white text contrast (see the foundation report).

## Re-run (2026-12-30)
- Accounts: the five Motivation specs now sign in as qa136. They used e2e258 to e2e262, which do not exist on QA.
- Result: 33 of 33 pass in one run (one worker, 3.0 min). The 12 earlier failures were sign-in and timing, not the new copy or the Save button.
- Spec fixes only: the reflect spec opens `/personal/motivation?tool=reflect` (the `/reflect` URL redirects, and a fill made before the redirect was lost). The history test waits for "1 saved" before it opens the history and clicks Clear.
- Screenshots: the ChartsPage error overlay is gone; desktop Quote light and phone Reflect dark show no sideways scroll or console errors.
- Still open: the sticky "Get my quote" bar covers the bottom of "More options" at 1366 x 768 (shared request 1).
- Not verified: real AI output; keyboard and screen reader walk-through; contrast measured.
