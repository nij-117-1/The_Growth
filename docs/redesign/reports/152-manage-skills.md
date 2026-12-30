# 152 Manage skills (/skills)

Goal: a learner sees every skill, knows which one their tools and AI work on, switches in one tap, adds, edits or deletes safely, and jumps to its board or maps.

## What was wrong
- Every skill was a card with five equal buttons (Use, Open board, Maps and trees, Edit, Delete); the card in use was only a small badge.
- The empty state was generic text with no example.
- At 50 skills the "New skill" button was disabled with no reason shown.
- Nothing on the page said what is sent to the AI.
- No state for "no skill in use" (happens after the active skill is deleted).
- Switching and deleting gave no pending label on the button.

## What changed
- New feature folder `features/skills-page/`: `components/skills-page.tsx` (the page, marked "Adopted design") and `lib/skill-list.ts` with its `skill-list.test.ts`.
- The skill in use is a highlighted "In use now" panel with its name, kind, goal, "Open its board" (primary) and "Maps and trees".
- Other skills are one-line rows with "Use this skill" (shows "Switching…" while it runs) and icon Edit and Delete (44px on phones).
- Empty state keeps its text and adds a labelled example skill (Spanish).
- No skill in use: a panel asks the learner to pick one.
- At the limit: a notice says why "New skill" is disabled and how to free a slot.
- A line under the header says what is sent to the model (name, kind, goal, level, hours, equipment, constraints, notes).
- `app/(authenticated)/skills/page.tsx` now renders `SkillsPage`. Data, actions, the add/edit dialog and the delete confirm are unchanged (reused by import).
- `test_setup/e2e/specs/skills.spec.ts` updated to the new layout (the in-use panel is a region; the list is "Other skills"; empty state checks the example).

## Verified
- `skill-list.test.ts`: 8 of 8 pass (`node -e "require('jiti')(process.cwd())(...)"`).
- `tsc --noEmit`: 12 errors in the tree, none in `skills-page` or the `/skills` route.
- Screenshots at 1366 and 390, light and dark, for filled, no-choice, empty and limit (50) states. No sideways scrolling; no console errors on the phone runs.
- Scripted flows on qa152: switch (Thai boxing moves into the panel), edit with save (dialog closes), delete with confirm (row removed).
- Spec `skills.spec.ts` (account e2e293): last run 5 of 6 passed. The one failure was a sign-in redirect timeout at `signIn`, not the page. Earlier runs had sign-in timeouts and one dialog stuck on "Saving..." for over 20s; dev-server lag, not reproduced in the scripted run.

## Not verified
- Keyboard walk-through and screen reader.
- Contrast was checked by eye only, not measured. The "In use now" label was changed to foreground text with a green dot because brand green on the tinted panel looked low contrast.
- Reduced motion (the page has no animation of its own).
- Real data sizes beyond 3 skills and the 50 limit.
- Router refresh takes several seconds on the dev server; not timed in production.

## Data changes in QA
- Wrote fake skills to `/tmp/opencode/qa/data/user-data/qa152/master-subjects.json` (Spanish in use, Thai boxing, Drawing). The account now shows those three.
- Recreated the qa152 login state file when the old session expired.

## Other things seen
- The QA server logged a compile error in `features/utilities/rss/hooks/useReadState.ts` (`markReadAction` missing export) during one desktop load. That is another app's work in progress; not touched.

## Shared requests
- `webui/src/features/master-subject/components/skill-manager.tsx` is no longer used by any page (its only user was `/skills`). It is in a shared folder, so I left it. Owner may delete it.

## Open decisions for the owner
- Should Delete on the skill in use stay one icon tap (with confirm), or be moved into the Edit dialog?
- Skill progress (for example, board completion) is not shown on this page; it would need a shared data read. Not added.
