# 127 Reminders (/tasks/reminders)

Status: done for the planned scope. Not built: snooze, manual "done" on the page, AI-written reminders (see below).

## Goal
Help a person repeat small habits (water, stretch, wind-down) without thinking about the schedule, and see that they are keeping up. Today's page is a form plus a list of configuration sentences, so it shows no progress, and an alert is only a toast with nothing to do.

## Is it achieving it?
Partly. Setup works and the examples help. But the page cannot answer "did I do it today?", an alert has no action, and the add form shows no result until it is saved. Alerts also depend on an open tab, and the page says so, which is correct.

## What was wrong
- An alert could only be closed. Nothing was recorded, so there was no history or progress.
- The page showed only "Next: ..." per card. No totals for the day.
- The form gave no preview of the schedule; the person had to save to see it.
- The header description was long and repeated the alert warning.
- Weekday chips wrapped on phones, leaving "Sun" alone on a second row.
- The alert's Done and Skip buttons were about 24px tall on phones (below the 44px rule).

## Inventor ideas (short list)
- Sharp: Done and Skip buttons on the alert itself. Built.
- New way: a day strip showing each fire time as done, skipped or still to come. Not built; the Today summary is the small first step.
- Moonshot: type "remind me to drink water every 2 hours at work" and have a model fill the form. Not built: it needs a server model call, a labelled preview, and a privacy review first.

## What changed
- New per-user log, `tools-reminders-log`, of answers (Done or Skipped) per fire time. Kept 14 days, at most 500 entries. Reminder data is unchanged.
- Alert toast: Done and Skip buttons. Each answer is confirmed in a short toast, and other tabs refresh (`answerReminderAction` in `actions.ts`).
- Page: a "Today" summary with Done, Skipped and Next alert (time and name). Each card shows "Today: n done · n skipped".
- Form: "Preview:" line in words, for example "Drink water · Every 2 hours · 09:00–21:00 · Every day".
- Weekday chips: 4 columns on phones, wrapping on larger screens, still 44px tall.
- Header copy shortened. `// Adopted design` comment added above `RemindersPage`.
- Route `tasks/reminders/page.tsx` reads the log on the server and passes it in.
- New files: `lib/log.ts`, `lib/log.test.ts`, `hooks/useReminderLog.ts`, `components/TodaySummary.tsx`. Spec: two tests added.

## Verified
- Unit tests (`node:test`): log 7 pass, draft 8 pass, schedule 44 pass, validate 40 pass, alerts 7 pass, calendar 9 pass.
- `npx tsc --noEmit -p .` in webui: exit 0, no errors anywhere.
- QA flow on qa127, real clock: two 5-minute reminders. At 10:45 the Done and Skip toasts fired, the answers were logged, and after reload the page showed Done 1, Skipped 1, with "Today: 0 done · 1 skipped" on one card. The next alert time was correct.
- Screenshots at 1366 and 390, light and dark, with filled data: no sideways scroll, no console errors. The dialog preview and the phone weekday grid were checked by eye.
- Phone alert toast: Done 48×44 px, Skip 42×44 px (measured after the class change).
- Existing spec `tasks-reminders.spec.ts`: 6 of 8 passed in one run. The two new tests passed on rerun.

## Not verified
- Done and Skip were clicked on the desktop only, in the QA flow. The phone click path uses the same code, but I did not click it on a phone.
- Keyboard walk-through, screen reader, and contrast of the preview box and toast buttons (not measured).
- Browser notifications (blocked in the QA browser); time zones other than UTC.

## Failures seen, not caused by this change
- `tasks-reminders.spec.ts` "first run" test expects an empty account. e2e302 now has saved reminders, so it fails on any rerun. It needs a fresh account or the test should not assume an empty list.
- One run hit the sign-in page (flaky sign-in). A rerun passed.
- `actions.test.ts` fails under the plain jiti command ("Cannot find module '@/features/...'"). `actions.ts` already imported `@/` modules before this change.

## Shared requests
None. I did not edit `components/ui/sonner.tsx`. The toast button sizes are set per toast with `classNames`.

## Open decisions for the owner
- Snooze (for example 10 minutes) on the alert. It needs state in the scheduler; not built.
- Whether a manual "I did it" button on the page is wanted (today it works only from an alert).
- Keep the answer log for 14 days, as built, or change it.
- Whether to show "missed" (fire time passed with no answer). Not built: the app cannot tell a closed tab from a missed alert.
