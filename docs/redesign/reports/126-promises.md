# 126 Promises (/personal/promises)

## Goal
Help a person write a small promise, keep it, and look back once a week. It should feel like trust-building, not a score. Users: anyone using the Personal skill.

Is it achieving it: Partly. The add, kept, not kept, and delete actions worked, but the weekly check was just one line of grey text among equal-weight rows, the empty state was one faint sentence with no action, and the list did not separate what needed doing from what was finished.

## What was wrong
- The weekly check ("Time for the weekly check") was small text on each card; nothing grouped or led with what was due.
- Every item had the same visual weight, so kept and open promises looked alike.
- The empty state was one small grey line with no example to act on.
- Saving and error messages sat at the bottom of the list, far from the form on a phone.
- Loading was a bare line of text.

## What changed
- Promises are grouped into sections: Time to check (due for the weekly check, most overdue first, with the question "Did you keep it?"), Open, Not kept, Kept. Kept items are muted and sit last.
- A count line under the form (for example "2 to check · 1 open · 1 kept"). Counts only, no score or streak, as before.
- The header uses the shared PageHeader. Empty state uses EmptyState with three example buttons that fill the field and focus it (they do not save).
- Status and error messages sit under the form. Error uses ErrorState (role alert). Saving shows "Saving…" in the status line.
- Item actions in a two-column grid on phones; every target is 44px.
- loading.tsx uses LoadingState.
- New pure logic in `features/people/components/promise-sections.ts` (grouping and summary). Tested.
- Adopted design comment added above `Promises` in Promises.tsx.

Same actions, same data, same labels for existing buttons ("Kept it", "Still working on it", "Could not keep it", "Reopen", two-tap "Delete"). Nothing removed or merged. Stored format unchanged (`people.promises`, scoped to the user).

## Verified
- Type check: `npx tsc --noEmit -p .` from webui/ shows 0 errors in the whole project.
- Unit tests: `promises.test.ts` 8 of 8 pass (4 existing for the rules, 4 new for grouping and the summary).
- Screenshots (qa126, seeded with 5 fake promises, and empty): 1366 and 390 wide, light and dark. No sideways overflow, no console errors.
- Interaction script on the QA server (qa126): Add disabled until typed; add clears the field and shows "Added."; Kept it; Reopen; Could not keep it shows the apology link to /personal/feel; two-tap delete. All passed.
- Empty-state example fills the field, focuses it, enables Add; target 44px on phone.
- Spec `test_setup/e2e/specs/personal-promises.spec.ts` (account e2e265): 8 of 8 after a re-run. First run had 3 failures at sign-in (login POST took about 6s against a 20s limit on the slow dev server); the re-run of those three passed.

## Not verified
- Keyboard walk-through and focus ring on the new sections (buttons use the shared focus styles; not checked by eye).
- Screen reader reading of the sections and status line.
- Error state on screen: needs a server failure, not triggered.
- Contrast of the muted "Kept" text was not measured.
- Long lists (50-item cap) and long promise text (200 characters) not screenshotted.

## Changes outside the route
- `test_setup/e2e/specs/personal-promises.spec.ts` (this app's spec): empty-state text updated to "No promises yet"; status checks scoped to the page's live region (the Next dev overlay also uses role="status"); two new tests (example fill, new promise under Open).

## Shared requests
None. `features/people/lib/model.ts`, `store.ts`, and `actions.ts` are shared with the hard-talk, everyday-talk, and practice apps; I did not edit them.

## Open decisions for the owner
- Dates still show as raw ISO ("Made 2026-12-18"), as before. A friendlier date would need a shared formatter.
- "Still working on it" restarts the weekly timer (existing behaviour, kept). Say if you want it to snooze for a set time instead.
- Phone action buttons are now a 2-by-2 grid; check that "Still working on it" fits on very narrow phones (320px) if you support them.
