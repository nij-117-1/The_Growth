# 113 Bounce back (/personal/feel/bounce-back)

## Goal
After something goes wrong, a person writes what happened, sorts what was theirs and what was not, picks one small step, then comes back to say how it went. The page is for returning to the step, not only for writing the entry. No AI is involved.

Achieving it: Partly. Saving and the "I tried it" record worked, but the step to come back to sat in a side column (below the fold on phones), the save button gave no reason when disabled, and the empty state was plain text.

## What was wrong
- The open step was in the right column; on a phone it was far below the form, so the return step was hard to find.
- "Save and try it" was disabled with no explanation.
- Form fields had no examples.
- Each entry's summary showed what happened, not the step to take, and the progress was not visible.

## What changed
- New "Your next step" card at the top: the newest open entry's step in large type, the optional "How did it go?" box and "I tried it", plus a closed "What happened, and the sorting" disclosure and Delete.
- Progress line under the title: "N of M small steps tried."
- The save button now says what is missing ("To save, add what happened and one small thing to try next.").
- Example text in each field's placeholder; the "To try" empty state keeps its example in a dashed box.
- Entries list: the card title is still what happened; each field now has its label on its own line.
- Logic moved to a pure file, `features/gym/feel/lib/bounce-back-view.ts` (split, next step, progress, missing fields), with `bounce-back-view.test.ts` (8 tests, node:test, passing).
- Adopted design comment added above `BounceBack` in `BounceBack.tsx`.
- Kept: all actions, stored data format, labels, status and alert texts, Delete two-tap, the help box, the danger check, and the "not sent to any AI" line. Nothing removed.

## What I verified
- Screenshots (qa113) at 1366 and 390 wide, light and dark, empty and filled (three entries, one tried). No sideways overflow, no console errors.
- Error state: one save request was failed in the browser. The alert showed, and both typed answers were kept.
- Playwright spec `test_setup/e2e/specs/personal-feel-bounce-back.spec.ts` updated and run against the QA server: 6 of 6 passed on the final code.
- Type check: `npx tsc --noEmit -p .` in `webui` reports no errors.
- Unit tests: `bounce-back-view.test.ts` 8 of 8; the existing `bounce-back.test.ts` 8 of 8 pass.

## What I did not verify
- Keyboard walk-through and screen reader.
- Measured contrast (the new card uses existing tokens only).
- Reduced motion: the page has no animation, so nothing was added.
- Real user data (none touched).
- The spec's status checks use a 30 s timeout because the QA dev server's save takes several seconds. The spec also has an intermittent sign-in failure on the QA server (the same flake noted in the foundation report). It passed on re-runs.

## Changes outside the app folder
- None to shared code. The new lib file sits in the shared `features/gym/feel/lib` folder but is named for this app.

## Shared requests
- None.

## Open decisions for the owner
- Only the newest open entry is shown as the next step; older open entries stay in "To try". Say if you want all of them shown at the top.
- The spec still signs in as `e2e248`, as before.
- The QA data for qa113 and e2e248 now contains tagged fake entries ("FAKE QA", "E2E fake bounce"). Delete them if you want a clean QA account.
