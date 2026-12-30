# 067 How to Be 1% (/learn/how-to-be-1-percent)

Goal: a learner names a field, gets a 4-week plan and one 20 to 30 minute action for today, and comes back daily to tick it off and change the plan. Done well when they always know the next step.

## Was it achieving it?
Partly. The start form was one long column with no picture of what comes out of it. Nothing on a path said which step was next. The check-in showed only a count. On desktop, the entry page used a narrow column and left the sides empty.

## What was wrong
- Empty state had no real example of a plan, and no account of the four steps.
- Desktop: one narrow column of form, with half the screen empty.
- Phone: the form sat about 700px below the fold, behind a guide the learner had not asked for.
- A path gave no sense of progress or of the next action.
- Check-in showed "3 of the last 7 days" as text only.
- Hours chips read "5", which is unclear beside "2 to 3" and "10 or more".
- Cards showed an extra empty band at the top (Card padding plus `pt-6`).

## What changed
- Entry page: shared `PageHeader` with the trophy icon. Desktop: two columns, with "How a path works" and a labelled example on the left and the start form on the right. Phone: the form comes first and the guide follows it. With saved paths, the list is on the left.
- New `PathGuide.tsx`: four steps and a fixed example, labelled "Not a real plan".
- New `JourneySteps.tsx` on every path: Answers, Talk with the coach, Your plan, Daily practice. Done steps are ticked, the current one is marked with `aria-current`, and a "Next:" sentence says what to do.
- New `lib/journey.ts` (pure, with `journey.test.ts`): works out the steps and the next action.
- Check-in: seven dots for the last seven days, with today ringed (`lastSevenDays` in `practice.ts`, tested).
- Hours chips and the path header now read "5 hours". Stored values ("2 to 3", "5", "10 or more") are unchanged.
- Removed the extra top padding in the one-percent cards (CoachChat, PlanPanel, TodayCard, workspace).
- "New path" with saved paths now has a line saying what a path is.
- Adopted-design comment is at the top of `OnePercentPage.tsx`.
- Spec `learn-how-to-be-1-percent.spec.ts`: hours chip name updated; checks the guide heading; Next button matched exactly (the Next.js dev overlay has a similar button).

Removed: nothing. All features are still there: start, edit answers, chat, build plan, section edit, revisions, history, restore, copy and download, practice check-in, map this, delete.

## What I verified
- `tsc --noEmit` on the whole webui: 0 errors after the final edit.
- Pure tests: `journey.test.ts` (5 pass), `practice.test.ts` (6 pass), `versions.test.ts` and `diff.test.ts` pass.
- Screenshots (QA account qa067, seeded with one subject, a path with a plan and practice days, and a path with only the coach's first message):
  - Entry (no paths), 1366 and 390, light and dark.
  - Saved paths list, 1366 and 390, light and dark.
  - Plan path, 1366 light and dark, 390 light.
  - New path (step 2), 1366 and 390.
  - No sideways overflow at 1366 or 390 in any shot. No console errors.
- Real-viewport check at 390: the sticky "Start coaching" bar sits at the bottom of the screen while scrolling.
- Playwright, `learn-how-to-be-1-percent.spec.ts`, 5 of 5 passed on the second run. The first run had 2 `ERR_ABORTED` navigations on the cold QA dev server. This is a timing issue, not a logic change.

## What I did not verify
- The coach, plan build, plan revision and "Stop waiting" flows against a live model. The QA keys are dummies, so a coach send hangs. I saw the pending state and "Stop waiting" is present, but I did not confirm the in-session error message: a reload showed the failed message was not saved.
- Keyboard walk-through and screen reader.
- Contrast was not measured. The `--primary` open decision in 001 still applies.
- Filled-state checks use fake data I seeded for qa067 (`user-data/qa067/master-subjects.json`, `one-percent/qa067-path-*.json` in `/tmp/opencode/qa/data`).
- `store.test.ts` fails with the known `server-only` resolution error. I did not change the store.

## Options I considered (inventor)
- Sharp: a visible four-step strip and a real example on the empty state. Built.
- New way: no form; the coach asks for the four answers in chat. Not built. The form is stored and the plan depends on it, so this changes data and needs a decision.
- Moonshot: a weekly check-in where the coach reads the practice days and proposes changes. Not built. It needs a scheduler and notifications.

## Shared requests
None. All changes are in this app's folder and spec.

## Open decisions for the owner
- Choose the new-way option (chat-first start, no form) or keep the form. Changing this affects the stored path format.
- Phone result actions: on the filled plan at 390, the Copy/Download row showed icon-only buttons, and the dev overlay covered one of them. Not checked in production mode; the shared `ResultActions` may need a label check.
