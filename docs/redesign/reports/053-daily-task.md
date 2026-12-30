# 053 Task of the Day (/create/daily-task)

Route: `webui/src/app/(authenticated)/create/daily-task` (unchanged). Feature: `webui/src/features/practice/daily-task`.

## Goal
Give the learner one small practice task for today's master subject, let them pick it, and record how it went (Practice Log). The page achieves this only partly: it opens on a form of pain, level, minutes, focus, equipment and custom instructions, with nine fields before the main action. The history box is an empty dead end on a first visit.

## What was wrong
- Main action buried: "Show me today's choices" sat below every setting, even for a returning user with the same settings.
- Settings always fully open, so the page was a long form before any task.
- Loading showed the same "Working on your task…" text twice (one for screen readers, one visible) with no step named.
- After "Done" the page only said the task was done; no next step and no link to the Practice Log.
- No view of progress over time beyond a list of five tasks.
- Empty history was a single sentence, with no example.
- Buttons carried their own 44px classes, duplicating the shared Button rule.

## What changed
- Settings (level, minutes, focus, equipment, custom instructions) fold into one row, "Your settings", with a summary ("Some experience · 10 min"). Pain stays visible above it, since it is a safety question. The submit button sits right under the row.
- Loading: one visible status line that names the step ("Writing today's choices from your last 5 tasks…", "Saving to your Practice Log…"). The input stays on screen.
- Done or skipped: a "Done for today" card (minutes saved, feel, link to Practice Log) or "Skipped for today".
- New "Last 7 days" strip: done, skipped, to do, no task, with a count and a legend. It is counted from the last 5 tasks, and the note says so.
- Empty history: an EmptyState with a real example.
- Header uses the shared PageHeader. The no-subject state uses PageHeader and EmptyState and keeps its h1 and copy.
- Removed the hand-set heights on buttons (the shared Button handles touch size).
- Pure logic: `lib/week.ts` with `lib/week.test.ts` (5 tests, pass).
- Adopted design comment at the top of `DailyTaskPage.tsx`.
- Data, server actions, AI prompts and the stored format are unchanged.

## Verified
- Screenshots at 1366 and 390, light and dark, empty, filled (open task), choices and done states: no sideways overflow, no console errors.
- Full click flow on QA account qa053 at both widths: submit, choices (basic fallback, since there is no model in QA), choose, pick feel, Done, Done card.
- No-subject state at 390.
- Playwright `create-daily-task.spec.ts`: 4 of 4 pass, after I added an assertion for the new empty-state title.
- `node:test` for `week.test.ts` (5) and the existing `daily-task.test.ts` (4): pass.
- `tsc --noEmit`: no errors in the daily-task folders.

## Not verified
- The loading state was not captured on screen (the basic fallback is too fast); it uses the shared LoadingState.
- AI-written choices (no model in QA), and "Harder"/"Easier" with the AI.
- Sharp-pain and red-flag paths in the browser (server logic not changed; the pain form was not exercised).
- Screen reader and full keyboard walk-through.
- `actions.test.ts` was not run.

## QA data
Created for qa053 in `/tmp/opencode/qa/data/user-data/qa053/`: `master-subjects.json` (subject "QA Guitar", kind mixed) and `daily-task.json` (fake history). Left in place.

## Shared requests
None.

## Open decisions for the owner
- The primary green under white text is the known contrast issue from 001 (`--primary`). The Done and choice buttons use it.
- The "Done" button needs a feel answer first. I kept that rule; an option is to default to "right".
