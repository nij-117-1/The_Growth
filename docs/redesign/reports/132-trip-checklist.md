# 132 Trip checklist (/personal/trip-checklist)

Goal: someone getting ready for a trip can see what is still missing, do the next step in one tap, and know when they are ready. Feature is a fixed checklist of 17 items in five sections, plus the person's own items and a reset for a new trip.

## Is it achieving it
Partly. The checklist and saving worked and the layout was clean on both widths. But all 17 items looked equal, progress was one line of text, nothing said what to do next, and a finished trip showed no result.

## Ideas (inventor)
- Sharp: a progress bar, a count per section, and a "Next up" card with one "Mark done". Built.
- New way: group items by when they are due (eight weeks before, the day before). Not built: needs a new field in the stored data.
- Moonshot: pull entry rules for the destination from official sources. Not built: it would need a model and a source check, and the page says rules differ by country already.

## What was wrong
- No sense of progress beyond a count, and no per-section progress.
- No next step: the person had to scan 17 boxes to find what was left.
- Finished trip: no result, only the count changed.
- Errors: a plain line with no retry; the change had to be made again by hand.
- Loading: plain text, not the shared loading state.
- "Start a new trip" stayed armed when focus left it.

## What changed
- Progress bar (role progressbar, token colour) under the status line; the status line text is unchanged.
- "Next up" card with the first unticked item and a 44px "Mark done" button, placed above the lists.
- Each section and "Your own items" shows "n of m".
- Finished state: "All n ready. Your trip is ready to go." and a note that it is saved to the activity log.
- Errors use the shared ErrorState with "Try again", which repeats the same change. Typed text is kept.
- Loading uses the shared LoadingState (same role and text).
- Reset disarms on blur (house style, as in TwoTapDelete).
- Pure logic in list.ts: allItems, nextItem, OWN_TITLE. New list.test.ts (5 tests, node:test).
- Stored data, server action, activity-log rules and the roleplay link are unchanged.
- The adopted-design comment is at the top of TripChecklist.tsx.

## What I verified
- node:test: list.test.ts 5 of 5 pass; reducer.test.ts 5 of 5 pass.
- `npx tsc --noEmit -p .` from webui: no output (no errors anywhere).
- Screenshots (QA, account qa132) before and after: 1366 and 390, light and dark. No sideways scrolling; console clean apart from the offline test.
- Flow script on qa132 (desktop): three Mark done clicks, own item added and ticked, offline Mark done showed the error with the tick not applied, Try again saved it, all 18 ticked showed the finished card, reload kept it. Phone dark finished screenshot checked. Account reset to 0 of 17 afterwards.

## What I did not verify
- Spec run: personal-trip-checklist.spec.ts now has one new test (Next up). Four runs did not pass all seven tests. The failures were sign-in as e2e268 timing out at 20 seconds, and actions still pending after 10 seconds. The QA server was very slow during the runs (load average about 16 to 18; /login took 15.5 seconds once). I did not reach a clean run, so the spec is not confirmed green.
- Screen reader and keyboard walk-through.
- Contrast of the white "Mark done" text on the green primary: not measured (see open decision). Muted small text on the tinted card: estimated about 4.8:1 from the tokens.

## Shared requests
None.

## Open decision for the owner
- White text on the primary green (used by "Mark done" and "Add") is probably under 4.5:1. Same open point as report 001. Changing `--primary` would fix it everywhere but changes the brand colour.
- The spec signs in as e2e268, not qa132. I kept e2e268 because it is the suite's account. Confirm it exists on the QA server if the spec is to run there.

## Re-run (2026-12-30)
- Spec now signs in as qa132, because e268 is not on the QA server. The open decision above is closed. Two runs: 7 of 7 passed both times.
- Unit tests: list.test.ts 5 of 5, reducer.test.ts 9 of 9. `npx tsc --noEmit -p .` exits 0.
- Contrast, measured from the light tokens (oklch converted to sRGB): white on `--primary` is 3.05:1, below 4.5:1 for normal text, so the open decision is confirmed. Muted text on the card is 5.10:1.
- Shared request: `--primary` in `app/globals.css` needs a darker green, or a dark label on it, to reach 4.5:1. It is a shared token, so the owner decides. Not changed here.
- Not verified: keyboard-only and screen reader walk-through.
