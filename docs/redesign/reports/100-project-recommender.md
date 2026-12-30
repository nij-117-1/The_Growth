# 100 Project Recommender (/work/projects)

Goal: help a learner pick a project, see how far they have got, and keep going. Main actions: generate ideas, save them, track status. Today's page does this, but the first run is slow to start and My Projects does not show progress.

## What was wrong
- The page used its own heading block, not the shared PageHeader. On a phone the description was cut off after one line.
- The Generate empty state gave an example sentence but nothing to tap, so the first run needed the learner to invent a topic.
- While ideas were being found, the only feedback was a plain line of text.
- After saving, the notice did not say where the saved ideas went.
- My Projects showed the counts as a sentence, with no progress and no next step.
- The search box truncated its placeholder on desktop.
- "Save all (0)" stayed on screen after everything was saved.

## What changed
- Page header: `PageHeader` (icon, title, description). One h1 kept, so the existing spec still finds it.
- My Projects: a progress card with "N of M done", a bar (role progressbar, reduced motion respected), counts in words, and "Keep going" or "Next up" for the newest in-progress (or else not-started) project. Says so when everything is done.
- Generate empty state: `EmptyState` with three example topics to tap, which fill the topic field. Tapping does not generate; the learner still presses Generate.
- Loading: `LoadingState` from `features/common/components/states` in place of plain text (two messages).
- Save notice: a "View in My Projects" link (44px tall) after a successful save.
- "Save all" reads "All saved" when nothing is left to save.
- Search box is wider on desktop (sm:w-80).
- New pure logic: `lib/progress.ts` (`projectProgress`, `nextUpProject`) with `lib/progress.test.ts` (5 tests, node:test, passing).
- Adopted-design comment at the top of `ProjectsHubPage.tsx`.
- Unchanged: saving, editing, comments, undo, status, Blueprint tab, the `?tool=ideas` redirect, props and stored data format (`learning.projects.generate.v2` and `learning-projects.json`).

## What I verified
- `progress.test.ts`: 5 of 5 pass (run with the jiti command from webui/AGENTS.md).
- `tsc --noEmit`: no errors in `features/learning/projects` or `work/projects`.
- Screenshots of qa100 at 1366 and 390, light and dark, for: empty My Projects, empty Generate, filled My Projects (list view, phone and desktop), and a fake saved result on Generate. No sideways scrolling, no console errors.
- Success path: with a fake stored result (no model call), "Save all" saved two projects, the notice and link appeared, and the link opened My Projects with its tab selected (desktop and phone).
- Playwright, the five `work-projects*` specs on qa100's e2e account: 26 of 29 passed on the first full run. The 3 failures were: the empty-state copy (changed on purpose, spec updated, and a new spec added for tapping an example topic); a sign-in redirect to /login (flake, same as the foundation run); a "Target Mastery" lookup that timed out (flake). On rerun, the generate spec passed 6 of 6, the blueprint spec passed its failing test alone, and the ideas spec passed 17 of 17 on its second run. The sign-in and timing flakes are not fixed here.

## What I did not verify
- Real model output and the model error state (QA has dummy keys, so generation was not run; the error path is unchanged).
- Keyboard walk-through and a screen reader pass.
- "Keep going" does not open the project. The browser's sheet is internal to SavedProjectsBrowser; making it open would need that component to accept a selected id. Not done in this run.
- The Blueprint tab is unchanged and was not reviewed.

## QA data changed (qa100 only)
- `/tmp/opencode/qa/data/user-data/qa100/master-subjects.json`: a fake active subject `ms1`. Without it, the scoped list is always empty for this account.
- `/tmp/opencode/qa/data/learning-projects.json`: five fake projects tagged `ms1`. These are overwritten by the last seed.

## Shared requests
None.

## Open decision for the owner
- Should "Keep going" open the project directly? It needs a small change to `SavedProjectsBrowser` (accept a selected id). It is inside this app's folder, so it can be done in a later pass.
