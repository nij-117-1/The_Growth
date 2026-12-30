# 106 Body Basics (/personal/body)

Status: done for this run. Not yet checked by a reviewer on real data.

## Goal
One place to see today's four daily areas (sleep, water and food, movement, the 5 minute check), the single next step, and progress over time. A person should be able to log a glass of water or a walk in one or two taps and see that it counted.

## Goal check (before)
Partly. The "For today" card gives one clear step. But the four areas were spread over six cards with no summary, no sense of progress across days, empty states with no example, and a food habit "not done" icon at 20% opacity that was nearly invisible.

## What changed
- "Today so far" row under the next-step card: Sleep, Water, Food habits, Movement, each a link to its section with the current value.
- "Your last 7 days" strip: seven day cells with one dot per area (filled = logged, open = not logged) and an "n/4" count. Missed days are shown plainly, with no penalty. Each day has a screen-reader sentence.
- Empty-state examples: sleep ("in bed at 23:00 and up at 07:00 is 8 hours") and movement ("a 20 minute walk counts").
- Food habits: an open circle when not done, a check when done (was an invisible faded check).
- Grid cards stretch to equal height on desktop (was `items-start`, leaving gaps).
- Anchors `#sleep` and `#food` added. `#move` and `#check` kept.
- Unchanged: all props, server actions, data formats, the two-tap delete, the Recent entries details, the Food diary, Timers and Reminders links, the age group select, and the sleep and check flows.
- New pure helpers in `features/body/lib/body.ts`: `weekOverview`, `areasLoggedToday`.

## What I verified
- TypeScript: `npx tsc --noEmit -p .` from `webui/`, 0 errors in the whole project at the time of the run.
- Pure logic: `lib/week-overview.test.ts` (3 tests, new) and the existing Body `*.test.ts` files that run with jiti (body, body-states, presets, sleep, timer-presets: all pass).
- Screenshots on the QA server, as qa106: 1366 and 390, light and dark, empty and filled. No sideways overflow, no console errors.
- Filled state: real clicks for three glasses, two food habits, and a 20 minute walk. The values reloaded from the server (the walk shows as 40 min in the cumulative QA data).
- Playwright `personal-body.spec.ts` (updated: one new test for the today row and the 7-day strip): 9 tests. 8 passed on the first run. The food-habit toggle failed once (button still disabled after 10s, during a QA server recompile) and passed on rerun.

## Not verified
- Sleep filled state (a logged night on the strip and the sleep chip): not seeded.
- Error state of the Body actions (no failure was forced).
- Keyboard walk-through and screen reader reading of the strip.
- Phone dots at 390 were checked by eye only, not measured.
- `actions.test.ts` and `sleep-actions.test.ts` printed no TAP summary when run with jiti. This is consistent with the known `server-only` issue, but I did not confirm it.

## Shared requests
None.

## Open decisions for the owner
- The selected food habit button uses white text on the primary green. This is the same contrast question as in 001-foundation (not measured here). Darkening `--primary` would fix it everywhere.
- The "Delete Body data" button is a ghost button. It is kept as it was, with its two-tap confirm.
- Whether the 7-day strip should be the main progress view or a link to the sleep trend page.
