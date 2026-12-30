# 109 Daily Schedule (/tasks/daily-schedule, +[id])

Goal: tick off today's tasks in order, add a task without losing the day's view, and see clearly that a change was saved. Today's page does the first part well (day strip, progress, one-tap check-in). It fails the second: adding a task meant leaving Today for the Manage tab and filling in a long form, and the page gave no sign that a save was in flight or done.

## What was wrong
- Adding a task from Today switched to Manage and opened the full form (name, time, how often, tracking, notes, colour), even for a name and a time.
- No clear next action: the eye had to find the open task among the list.
- Saving was silent until it failed, so a check-in could be lost if the page was left mid-save.
- Detail page: five stat cards left one orphan on phones.

## What changed
- Today: a "Next up" card at the top of the list (earliest open task, or a missed one still open), with one button: Mark done, or Log target for counted tasks. Pure rule in `lib/next-task.ts`.
- Today: "Add a task" Quick add (name, optional time). Desktop: a side rail beside the list, sticky. Phone: below the list. Defaults: every day, yes/no, any time, rotating colour. Success message in a live region; the name clears; errors in `role="alert"`.
- "More options" in Quick add opens the full form with the name and time already filled in (the form takes an optional `draft`).
- Save status next to the tabs: "Saving…" then "Saved" for 2 s. Leaving the page while a save is in flight asks first (`beforeunload`).
- Page title uses the shared `PageHeader` (icon CalendarClock).
- Detail page: the fifth stat card spans two columns on phones.
- Unchanged: data format, namespace, server action, Dashboard, Manage, the Welcome starters, "Create my own task", all props used by other pages.
- Adopted-design comment placed above `HabitTrackerPage`.

## Verified
- `npx tsc --noEmit -p .`: no errors.
- `lib/next-task.test.ts` (new, node:test): 6 pass. Existing `habits`, `dates`, `metrics`, `habit-rules` tests still pass.
- Screenshots (qa109, filled data), 1366 and 390, light and dark: no sideways scrolling, no console errors. Empty state at 1366 checked.
- Flow script (qa109): Mark done → "Saving…" → "Saved"; empty Quick add shows the alert; a valid add appears in the list; More options opens Manage with name and time filled.
- Playwright `tasks-daily-schedule.spec.ts` and `tasks-daily-schedule-id.spec.ts` (updated, see below): last run 8 of 11 passed. The 3 failures were all sign-in timeouts to /login on the shared QA server, which reached load average 42. Earlier runs failed for the same reason, and one failure was a real race (see Changes to specs). Not a green run.

## Not verified
- Clicking "Log 8 glasses" in Next up, and Quick add at the 50-task limit (code path reviewed, not clicked).
- Keyboard walk-through, screen reader, contrast measured, reduced motion (no new motion added).
- Detail page dark mode and phone after the stat change (not re-shot).
- Dashboard and Manage: not changed; not re-shot in this run.

## Changes to specs (test_setup/e2e/specs, this app only)
- `tasks-daily-schedule.spec.ts`: tab clicks retry until the tab is selected (a click before hydration did nothing); deleting and adding wait for "Saving…" to clear before the next navigation.
- `tasks-daily-schedule-id.spec.ts`: the same save wait in `createTask`; per-attempt link timeout 10 s; overall 60 s.

## Shared requests
- None. Nothing under `features/common`, `components/`, layouts or `globals.css` was edited.
- Note: `features/tools/daily-schedule` is also imported by `features/growth` (lib only: `habits.ts`, `metrics.ts`, whose exports are unchanged). `/habits`, `/tasks/habits` and `/tools/habit-tracker` only redirect here. Their specs (`habits*.spec.ts`, `tasks-habits*.spec.ts`, `tools-habit-tracker.spec.ts`) were not run. They still find "Create my own task" and Manage's "Add a task".

## Open decisions for the owner
- The detail page has no Edit, Archive or Pause. Those are on Manage only. Suggest adding them there.
- "Next up" picks a weekly task (Exercise, 7:00 AM) when its time is earliest. Keep, or prefer daily tasks?
- The desktop rail holds only Quick add. It could also hold a short "all-done day streak" (already computed on Dashboard).

## Re-run (2026-12-30)
- Specs: account e2e297 and e2e298 are not on QA, so both specs now sign in as qa109. `tasks-daily-schedule-id.spec.ts`: 4 of 4 pass. `tasks-daily-schedule.spec.ts`: 8 of 8 pass (full file, final run).
- Added one spec test: Quick add on Today. Empty name is refused ("Give the task a name first."), a name adds a task, the name clears, and the Next up heading shows.
- Screenshots (qa109, dark, 390): Today with Next up, Quick add and task list; detail page with the five stat cards (the fifth spans two columns). No sideways overflow, no console errors.
- Not verified: clicking "Log N" in Next up, detail page at 1366 dark, keyboard and screen reader, Dashboard and Manage (unchanged).
