# 102 Practice Log & Timer (/organise/practice-log)

Status: done for this pass (three targeted changes, no repaint).

## Goal
A learner logs a practice session in under a minute, sees what to work on next time, and can see they are getting somewhere (this week's minutes, streak). Who: someone training a physical or creative skill, often on a phone.

## Is today's page achieving it?
Partly. Logging and "Next time" carry-over work well. Progress was a single small line in the header, visible only on the Log tab, and the save gave a bare "Session saved." with no result. The empty session list was a sentence with no example.

## What changed
- New "This week" strip above the tabs (`components/WeekStrip.tsx`): one cell per day, Monday first, with minutes; today is outlined, future days are dashed; shows the weekly total against the target and the streak. Visible on all three tabs.
- The save confirmation now states the result: "Saved 25 min. This week: 70 of 180 min." (`lib/week.ts`, `savedNoteText`). It shows only until the person starts typing minutes again.
- Empty session list: a plain example card labelled "Example, not saved", in place of the sentence.
- Saved sessions list has a visible "Saved sessions" heading with a total count.
- Removed the old header line "This week: … · Streak" (its content moved into the strip).
- Form field order, data format, debrief, timer and insights are unchanged.
- Adopted-design comment added above `PracticeLogPage`.
- New pure logic: `lib/week.ts` with `lib/week.test.ts` (5 tests, node:test).
- `SessionForm` prop `justSaved` is replaced by `savedNote` (internal to this app).

## What I verified
- Type check: `npx tsc --noEmit -p .` from webui/, zero errors across the tree.
- `lib/week.test.ts`: 5 of 5 pass.
- Playwright spec `organise-practice-log.spec.ts` on the QA server: 6 of 6 pass (added a strip test and a save-message assertion).
- Screenshots (QA account qa102, seeded fake subject and sessions via the UI) at 1366 and 390, light and dark: week strip, filled list, saved state, AI debrief error state. No sideways overflow, no console errors.
- AI debrief error shows the plain message "Add a model profile…" in a role=alert, and the card stays usable.

## What I did not verify
- Empty session list example and the no-subject state: not seen on screen (qa102 has sessions and a subject, and I did not create another account).
- Timer and Insights tabs were not re-screenshotted after the strip was added above them.
- Screen reader and keyboard walk-through; focus rings were checked only by reading the classes.
- Real AI debrief output (no model in QA).
- Contrast of the green success line (text-success on bg-success/10) and of white on primary: not measured.
- Full-page phone screenshots show the sticky Save bar mid-form; this is a capture artifact, not checked on a real device.
- Weekly target display: qa102 has no hours-per-week set, so the "of N min" form was not seen.

## QA data note
qa102 now has a fake "Thai boxing" subject and about 11 sessions, including several duplicate "Shadow boxing" entries from the save and debrief checks. The spec account e2e231 also received one extra session per run.

## Shared requests
None.

## Open decisions for the owner
- Same as 001: success and primary text contrast depends on the brand green (`--primary`, `--success`). Not measured here.
- Should the strip show the weekly target as a bar (as Insights does) or stay as text? Left as text to keep the strip small.
