# 094 Boxing Coach (/wellbeing/martial-arts)

Status: done for the changes below. Not verified: keyboard walk-through, screen reader, a real AI-generated plan.

## Goal
Let a learner start today's solo session in one or two taps, see what to work on next, and see progress growing over time.

## Is it achieving it?
Partly. The session form is clear and the safety note is in place. But the 17-technique path was one long list (on a phone it sat under the form and the links), nothing said what to work on next, and "0 of 17 passed" was the only progress signal.

## What was wrong
- No next step: the learner had to scan 17 techniques to find where to start.
- On phones the technique path ran to a very long scroll, below the form and two link buttons.
- Progress was a sentence in a side panel, with no bar and no sense of movement.
- Stages had no counts, so a learner could not see how far through a stage they were.
- The header was a hand-built h1, not the shared PageHeader; the loading state was a bare line of text.

## What changed
- New "Your next step" card above the grid: the first ready or drilling technique in teaching order, its self-check line, a progress bar with "x of y passed by self-check", and a hint about today's session. A "Go to today's session" link appears while today's session is not done.
- Stages in the technique path are now native `<details>`, each with "x of y passed". Only the stage that holds the next technique starts open; the others fold away. The technique items are unchanged.
- Header uses the shared PageHeader with a dumbbell icon. Loading uses LoadingState.
- New pure logic in `lib/next-step.ts` (next technique, stage and overall counts, percent), with `lib/next-step.test.ts` (7 tests).
- Adopted-design comment added to `components/MartialArtsPage.tsx`.
- Unchanged: the session form (pain, minutes, AI call, red-flag handling), CompleteSession, SessionPlanView, stored data format, server actions, the safety note.

## What I considered and did not build
- Repeat last session's settings as a one-tap "same as last time": needs a stored preference, so left out of this run.
- A moonshot (camera-based stance check inside the coach): the app already has a photo check at /create/visual-feedback, so it links there instead.

## Verified
- Unit tests: `node -e "require('jiti')(process.cwd())('./src/features/practice/martial-arts/lib/next-step.test.ts')"`: 7 pass. The existing `martial-arts.test.ts` (7) and `curriculum.test.ts` (5) still pass.
- Type check `npx tsc --noEmit -p .` from webui: no errors at all.
- Screenshots on QA (qa094) at 1366 and 390, light and dark, both empty (no plan) and filled (fake plan and progress written to `/tmp/opencode/qa/data/user-data/qa094/martial-arts.json`). No sideways overflow; no console errors.
- Playwright `wellbeing-martial-arts.spec.ts` on the QA server: 7 of 7 pass. Updated the technique-path test (its `details` locator now targets the nested technique) and added a next-step card test.

## Not verified
- Keyboard walk-through and focus order; screen reader reading of the stage and technique details.
- A real AI session and the completed-session state on screen (the completed hint text is unchanged in code, not screenshot).
- Contrast of the progress bar track in dark mode (uses existing `bg-muted`, not measured).
- Empty state when no master subject is active shows the standalone record; checked on the empty account only.

## Shared requests
None.

## Open decision for the owner
- The QA fake data file `/tmp/opencode/qa/data/user-data/qa094/martial-arts.json` is left in place for the QA account. Delete it if you want qa094 empty again.
- The "Your next step" card repeats the progress count shown in the technique path header. I kept both, since the path header is the one the existing spec checks; remove one if you prefer.
