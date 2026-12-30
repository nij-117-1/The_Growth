# 147 My Path (/path) and My goal (/start)

Goal: one clear route from "no goal" to "today's session", with the saved goal shown exactly as stored.

Scope: `app/(authenticated)/path/page.tsx`, `start/page.tsx`, `features/goal/*`, `features/path/today/components/TodaySession.tsx` (not changed), specs `path.spec.ts` and `start.spec.ts`. Sub-routes under `/path/*` (map, coach, known, recovery) and `path/layout.tsx` are other apps and were not touched.

## What was wrong
- /start always showed "Kind of field" as "Any other field", even when the saved path was medicine or sport. Saving again then looked as if the field had been reset. The pack was never read back.
- Changing "Kind of field" on a goal that matched an existing path was silently ignored.
- /path with no path sent the person to the path map ("Make my path") first, skipping the one goal form that actually creates the path.
- The no-stage message on /path ("Add some on your path map") gave no real example of a checkpoint.
- The /start success state offered "Do your first exercise" and "Add the stages" but no way back to today's training.
- The form did not say what saving changes (My Path, master subject, Mind Gym time).

## What changed
- `features/goal/types.ts`, `lib/goal.ts`: `SharedGoal` gains `pack` (the active path's kind of field, or null). Additive; the dashboard reader in `features/today` ignores it.
- `components/GoalSetup.tsx`: starts from the saved kind of field. Success state now offers "Go to today's training", "Add the stages of your path" and "Do a short Mind Gym exercise". The help text says what saving sets.
- `features/goal/actions.ts`: when the goal matches an existing path, the chosen kind of field is saved to that path too.
- `path/page.tsx`: first-run card leads with "Set my goal" (to /start) and a real example; the stages step now points at the path map.
- `start/page.tsx`: page header copy unchanged; "Adopted design" comment added at the top of the page and the main component.
- Both page files carry the `Adopted design` comment. The differences are listed there.

## Verified
- TypeScript: `npx tsc --noEmit -p .` from `webui/` gives zero errors in the whole project at the time of the run.
- `features/goal/lib/mapping.test.ts` (node:test via jiti): 4 of 4 pass. No new pure logic was added, so no new test file.
- Playwright flow on qa147: saved a medicine goal, reloaded, kind of field returned as "medicine" (it was "general" before the change), minutes and goal text kept.
- Screenshots of /path with fake stages (filled state) and without a path (empty state), /start after save, light and dark, 1366 and 390: no sideways overflow, no console errors.
- Specs `path.spec.ts` and `start.spec.ts` (run with E2E_BASE_URL=http://127.0.0.1:8120, workers=1): 8 of 10 passed on the first run. The 2 failures were at sign-in (redirect to /login), the flake named in the brief. On rerun, the 2 tests passed. The save-and-reload test needed a longer wait for the success text (the QA server was recompiling); the wait is now 60 s for that one assertion.

## Not verified
- Keyboard walk-through and screen reader output on either page.
- Filled Today state with real AI output (no model in QA). "Ask AI for detailed steps" was not clicked.
- The success state of /start was checked through the spec's text and link targets, not by looking at the screenshot.
- Phone layout of the filled Today page: the "Want more detail?" card still sits above "Where you are" on phones. Left unchanged on purpose.
- Contrast of white text on primary green (open decision in 001).

## Shared requests
None.

## Open decisions for the owner
- Changing "Kind of field" on /start now changes the saved path's kind of field, which changes the safety note and the example text on Today. Before this change it was ignored. Keep it, or make the field read-only once a path exists?
- The QA account qa147 now has fake data (a path with two stages, one ticked checkpoint) in `/tmp/opencode/qa/data/user-data/qa147/`. Not tracked by git.
