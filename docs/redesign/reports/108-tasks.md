# 108 Tasks (/tasks)

Status: partial. The list page is improved and verified. The task editor (`?task=`), the Projects and Labels manage screen, and the Upcoming and Completed views were not reviewed on screen.

## Goal
One calm list. A person captures a task in seconds, sees what is left for today, and knows the next step once the day is finished. The page is for daily use on a phone and a desktop.

## Is it achieving it
Partly. Capture works, the empty state has a real example, and the Today progress bar is clear. Gaps seen on screen (qa108, seeded with 8 fake tasks):
- On phones the view tabs wrapped counts onto a second line ("Today" over "2").
- On phones the quick-add placeholder was cut off ("Call Ravi tomo…"), and the syntax hint only appeared after focusing the field, so most people never saw it.
- Once the day was finished, Today said "Nothing due today" and offered "Try this example", which contradicted the progress bar above it.
- Nothing after "All done" told the person what comes next.

## What changed
- Today, when the day is finished: "Tomorrow is set: N tasks. See tomorrow", or "Nothing is set for tomorrow yet. Plan tomorrow". Both link to Upcoming. Counted by a new pure helper `openDueOn`.
- Today, finished day with an empty list: "Everything for today is finished. Nice work." The "Try this example" hint is hidden there.
- Phone view tabs: counts stay on one line (`whitespace-nowrap`, inline gap).
- Composer: placeholder is now "Add a task…". The syntax example and the list of readable words are always visible under the field, not only on focus.
- Adopted design comment added above `TasksPage`, listing the differences.
- Unchanged: all props, URLs, stored data formats, the composer's preview and chips, bulk select, the manage screen, and the editor.

## Verified
- Type check: `npx tsc --noEmit -p .` from webui/ reports zero errors across the project.
- Unit test: `src/features/tools/tasks/lib/list-view.test.ts` passes 5 of 5, including the new `openDueOn` case.
- Screenshots, qa108, after the changes: 1366 light and dark, and 390 light and dark, for the finished-day Today view. No sideways overflow and no console errors. Filled Inbox and finished Today were both looked at.
- Playwright `test_setup/e2e/specs/tasks.spec.ts` (account e2e295, QA server): 6 of 6 pass on the final run. I added one test, "the quick-add syntax hint is visible before the field is focused".
- The first spec run had 2 failures: a redirect to /login at sign-in (the known flake) and a heading not found right after a sync. Both passed on re-run. I did not change the spec for these.

## Not verified
- Keyboard walk-through and a screen reader pass.
- Contrast of inactive phone view tabs (muted text on the muted track) and of the primary-coloured "See tomorrow" link. Not measured.
- Upcoming, Completed, project and label views with filled data, and the task editor, were not screenshotted in this run.
- Subtasks, reminders and recurring tasks were not exercised.
- Seeded fake data (8 tasks, 2 completed) is in the qa108 QA data only, not in real data.

## Not changed on purpose
- The phone "Projects, labels & tools" button still takes its own row above the title. Folding it into the header would be a bigger layout change; left for a later pass.

## Shared requests
None.

## Open decisions for the owner
- Whether the phone top row should become a compact icon button beside the view tabs.
- The brand primary green behind white text (see 001-foundation) also affects the new "See tomorrow" link colour on the card, which uses `text-primary` on the background, not white text. It should be checked when the contrast decision is made.

## Re-run (2026-12-30)
- Spec `tasks.spec.ts`: 6 of 6 pass on QA (1 worker). Its account e2e295 is not on QA, so it now signs in as qa108.
- Changed: Completed empty state now gives a next step ("Nothing finished yet. Tick off a task and it lands here as proof of progress."). Screenshots: dark, phone.
- Filled states checked on qa108 (fake tasks added by script): Inbox (1366 light), Upcoming with Tomorrow and dated groups (1366 light), Inbox (390 light), Completed with a ticked task (390 dark), task editor (390 light). No sideways overflow, no console errors.
- Not verified: tablet, keyboard and screen reader walk-through, contrast of the Saved button and the Write tab (brand green and blue with white text), Projects and Labels screen on screen.
- Env: Playwright 1.66 wants chromium_headless_shell-1260, only 1200 is installed. I linked 1260 to the 1200 build in ~/.cache (outside the repo).
