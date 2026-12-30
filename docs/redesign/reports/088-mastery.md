# 088 Mastery (/test-yourself/mastery)

Goal: a person opens Mastery and knows what to do next (name a field, draft topics, or take the next exam), and can see how far they have proven their field. Today's page achieved this partly: the first run asked for a field with no example, the exam button was hidden inside a tab, and progress was only a sentence inside Territory.

## What was wrong
- First run: one text box with no examples and no picture of what happens next.
- The main action (examine) sat in the Examine tab, and an empty topic list sent the person to Territory to find the draft button.
- No progress visible on the other views (levels, open mistakes, checks due).
- Header was a plain h1, not the shared PageHeader; loading and error were a small text line.

## What changed
- New `lib/next-step.ts`: `nextStep` (one primary action: resume exam, draft topics, or examine the weakest spot, with the reason) and `fieldProgress` (levels, open mistakes, checks due).
- `MasteryApp.tsx`: shared `PageHeader`; progress line with a bar; a "Next step" card above the views (not on Examine, which already shows its own action); first run shows four tappable examples and the three steps; busy uses `LoadingState`, errors use `ErrorState`. Adopted-design comment added.
- `Examine.tsx`: with no topics, the empty state now has a "Draft my topics" button instead of pointing to Territory.
- Kept: all five views, field picker and Manage fields, two-tap removes, the privacy note, the Hostile room, the Sources and Mistakes screens, all server actions and stored data (no format change).
- Spec `test-yourself-mastery.spec.ts`: Territory draft locator uses `.first()` (two draft buttons can exist); new test for the next-step card.

## Verified
- `next-step.test.ts`: 6 tests pass with node:test. `mastery.test.ts` still passes.
- `tsc --noEmit`: 0 errors in the whole webui tree.
- Screenshots (qa088, 1366 and 390, light and dark): first run, filled Examine (verdict), Territory with next-step card. No sideways overflow, no console errors.
- Loading state seen on screen ("Writing your question…", button disabled).
- Playwright `test-yourself-mastery.spec.ts`: 8 of 8 pass on rerun. First run had 7 of 8: the Mistakes test clicked before hydration on a freshly compiled dev server; it passed on rerun.

## Not verified
- The error panel after a failed AI call: the QA model call did not return within my check, so the alert was not seen.
- The Examine empty state with the new Draft button, on screen (code only).
- Real AI output, the Hostile room in use, and filled Mistakes and Sources screens (not re-shot).
- Screen reader and full keyboard walk-through.
- Contrast of "Next step" label (brand green on tinted background) not measured.

## Shared requests
None.

## Open decisions for the owner
- Brand green with white text (already in 001-foundation): the primary buttons here use it too; it still needs measuring or darkening `--primary`.
- The next-step card is hidden on the Examine tab. If you prefer it everywhere, the Examine view's own button would need to go.
