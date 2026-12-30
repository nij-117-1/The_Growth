# 114 Sleep (/personal/body/sleep)

Status: done (design adopted, verified on QA; see "Not verified").
## Goal
Someone logs last night in one step, sees whether they met their goal, sees the last four weeks, and leaves with one change to try tonight. Today's page: Partly. The log worked, but it was four loose fields, the trend was text only, and the wind-down checklist looked saved but reset on reload.

## Ideas (inventor)
- Sharp, built: one log card that starts from the usual times, a feel scale, a live "7.5 hours, meets your goal" line, and a next step after saving.
- New way, built: the last 28 mornings as bars against the goal line.
- Moonshot, not built: a suggested bedtime from the pattern. Needs weeks of data and a clear "suggestion" label.

## What was wrong
- Log fields wrapped unevenly on phones, and Save sat at the edge of the row.
- "How it felt" was a select with "Skip" as the default.
- The wind-down ticks were not stored, so they reset on reload.
- Target bedtime saved on blur, with no button and no confirmation.
- Saving a date that already had a night overwrote it with no warning.
- "Back to Body" sat at the bottom of the right column.

## What changed
- Log card first. Times start from the usual pattern (median of the last 7 nights, midnight-aware), else 22:30 and 06:30.
- Picking a date that has a night loads it and says "Saving replaces it."
- Feel is five toggle buttons (a radio group). Optional; none selected means skip.
- Live preview of hours and the goal gap. Zero hours is refused with a message.
- After a save: "Saved: X hours", this week's average, and a link to plan tonight's wind-down.
- Last 4 weeks: 28 bars, goal line, legend, and text per bar for screen readers. Weekly text rows kept.
- Wind-down ticks saved per day ("n of 5 done"). The tick shows at once and rolls back if the save fails.
- Bedtime has its own "Save bedtime" button and a confirmation.
- "Back to Body" moved to the header. Unchanged: two-tap delete, experiment, calendar reminder, owner scoping, server rules.

## Data
- `BodyDoc` gained `windDown: { date, ids }[]`. Old stored files load with an empty list. Records stay per user.
- New code: `lib/sleep-view.ts` (usual times, bars, goal gap, tick rule), `components/SleepStrip.tsx`, action `setWindDownAction`.

## Verified
- `npx tsc --noEmit -p .` in webui: no errors.
- `node:test`: `sleep-view.test.ts` (9 pass). `body.test.ts`, `body-states.test.ts`, `sleep.test.ts`, `week-overview.test.ts`, `presets.test.ts`: all pass.
- QA (qa114, 127.0.0.1:8120): screenshots at 1366 and 390, light and dark, empty and filled (ten nights logged through the real form). No sideways overflow, no console errors on the page.
- Success state seen. Error state seen with the server blocked: alert shown, the tick rolled back, typed time kept.
- Ticks and bedtime survive a reload.
- `test_setup/e2e/specs/personal-body-sleep.spec.ts`: 6 of 6 pass on the final run (account e2e241, as the spec names).

## Not verified
- Keyboard walk-through and the focus ring on the quality buttons (`has-[:focus-visible]`), not seen on screen.
- Screen reader reading of the bar strip. Text is in place, but not tested with assistive tech.
- Contrast not measured for the bar colours.
- `sleep-actions.test.ts` and `actions.test.ts` do not run under plain jiti: `Cannot find module '@/features/activity-log/lib/store'` (the `@/` alias is not resolved). Their imports are unchanged by me, so the failure predates this work. Needs an alias-aware runner.
- Spec waits were lengthened (saves 30 s, sign-in 120 s): the QA dev server recompiles during `watch.sh` syncs.

## Notes on shared files (not edited for this task)
- `features/body/lib/body.ts`, `types.ts` and `actions.ts` are shared with the Body home page. My hunks are the `windDown` field and action only. Another agent's `weekOverview` hunks and the `BodyHome`/timer files are untouched.

## Shared requests
- `test_setup/e2e/support/session.ts` `signIn` clicks before the login page has hydrated, which can submit the form natively. The spec now has its own sign-in with a hydration wait. The shared helper should get the same fix.

## Open decisions for the owner
- Login form: if it is submitted before hydration, the username and password go into the URL (`/login?username=...&password=...`). Seen in the failing spec runs. This is an auth issue, not part of this page; please check the login form's submit path.
- Wind-down ticks are now stored per user per day. Confirm you want that data kept.
- "Save night" shows "Saving..." while any action on the page is pending (one shared pending state). Splitting it per action is a small follow-up.
