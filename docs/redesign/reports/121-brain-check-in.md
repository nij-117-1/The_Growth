# 121 Brain check-in (/personal/brain-check-in)

Goal: a person measures their own baseline in about 5 minutes and sees whether it moves over time. The page must not feel like a judged test, and it should say when to repeat.

Achieving it: Partly. The disclaimers, the skip options and the stop-without-saving rule were already good. The first screen was a five-bullet rules list above the only action. Progress showed only after a save. The first-run example was one sentence. The saved and error states gave no next step.

## What was wrong
- Rules list sat above the single primary action.
- No trend: scores appeared only below the rules, and only after a check-in existed.
- First run: a sentence describing an example, not an example.
- Saved state had no suggested next check-in; the failed state was a plain alert.
- Title was a bare h1, not the shared PageHeader.

## What changed
- Returning users open on a "Start a new check-in" card: last check-in date and a suggested next date (30 days, a suggestion, not a streak).
- Latest scores get a small bar per recent check-in ("Last N check-ins"), with the values in screen-reader text. Word, digit and reasoning bars are drawn against their maximum. Matching speed has a 300 ceiling nobody reaches, so its bars are drawn against your best in the window.
- First run: "No baseline yet" empty state with a labelled example (made-up numbers) and the not-IQ note.
- Rules moved under a closed "How the check-in works" disclosure (44px summary).
- Saved: next-check-in line. Saving: LoadingState. Failed: ErrorState with retry; scores stay on the page.
- Title uses PageHeader.
- New pure logic in `lib/check.ts`: `trendOf`, `suggestedNext`, `CEILING`, `REPEAT_DAYS`. `formatDay` in `components/shared.tsx`.

Unchanged: the four parts, stop and skip behaviour, scoring, storage format and namespace, delete history, server actions, store, page.tsx.

## Verified
- `npx tsc --noEmit -p .` in webui: 0 errors.
- `check.test.ts` with node:test: 12 pass (two new tests for trend and suggested date).
- `store.test.ts`: fails with "Cannot find module 'server-only'" (known, not caused by this change).
- Screenshots as qa121 at 1366 and 390, light and dark: first run, and filled with three fake check-ins (one span skipped). No sideways overflow, no console errors.
- Spec `personal-brain-check-in.spec.ts` run against qa121 through a temporary copy (deleted after): 7 of 7 passed on the third attempt. The first two attempts failed on sign-in and save timeouts while the shared QA server was overloaded (load average about 25). The spec was not weakened to get a pass.

## Not verified
- Saved and failed screens were not screenshotted. The spec confirms the saved text. The failed state was not triggered.
- Timed parts (words, digit span, matching speed, reasoning) were not re-screenshotted at phone width. Their code is unchanged.
- Keyboard walk-through and screen reader pass.
- Primary green contrast (open decision from 001-foundation) is still unmeasured.

## Spec changes (`test_setup/e2e/specs/personal-brain-check-in.spec.ts`)
- Rules test opens the disclosure first and asserts the rules are hidden before that.
- Header assertion uses the full description, so it is unambiguous once history exists.
- Account and the other tests are unchanged.

## QA data
- `/tmp/opencode/qa/data/user-data/qa121/gym.check.json` now holds `[]`. It was fake data seeded for screenshots.

## Shared requests
None from this task.

## Open decisions for the owner
- Matching-speed bars: scaled to your best in the window (current) or to a fixed ceiling, which would look nearly flat.
- Suggested repeat: 30 days, shown as a date. Confirm this does not read as pressure.
- First-time users see the rules collapsed. The example and the not-IQ note are visible; confirm that is enough.
