# 058 Visual Feedback (/create/visual-feedback)

Goal: a learner photographs their practice, gets the one or two things to fix, does the drill, retakes the photo and sees whether the fix showed. Today the page does the first step well. The loop (fix, drill, retake, compare) was split between a form, a history list far down the page, and a small chip row.

## What was wrong
- The saved skills were tiny unlabelled chips ("Practise again") above the form. Nothing showed how the last attempt went.
- After a retake, the earlier fixes were not shown. The only hint was one line of text.
- The next step was a sentence in a note under the critique, not a clear action.
- The empty result said what to do but showed no example of the output.
- Progress (ratings over time, past critiques) sat below the form. On a phone it was far down the page.

## What changed
- New `lib/loop.ts` (pure): one card per skill with latest average, change since the previous attempt at the same skill and rubric, and its first three fixes.
- New `components/SkillLoop.tsx`: "Practise again" cards as rows, each with a 44px Retake button (pressed state on the selected skill). Retake fills the skill name and the photo kind.
- Under the skill name, when it matches an earlier attempt: a card "Last time you were asked to fix" with those fixes.
- `FeedbackResult.tsx`: the Next paragraph is now "Your next step", an ordered list: do the drill (named), then take a new photo with the same name.
- Empty result: `EmptyState` with a sample critique, labelled "Sample text, not your data."
- `VisualFeedbackPage.tsx`: the chip row is removed; the header comment is the adopted-design note.
- `test_setup/e2e/specs/create-visual-feedback.spec.ts`: two tests wait for hydration before clicking; one new check for the sample label and no practice cards when there is no history.
- Kept: props, stored data format, the AI note, the "Get feedback" button, the rubric choice, the two-tap delete, and the existing critique view.

## Verified
- `lib/loop.test.ts`: 6 tests pass (`node:test`, run as AGENTS.md says).
- `npx tsc --noEmit -p .` from webui: 0 errors.
- Screenshots at 1366 and 390, light and dark, empty and filled (four fake critiques for qa058): no sideways overflow, no console errors. Fixed once: the cards truncated at desktop width, so they became rows.
- Flow for qa058: Retake shows the last-fixes card and sets the skill; opening a saved critique shows "Your next step" at both widths.
- Error state: a real photo sent with "Figure drawing" returns the server's "add a model profile" message in a role="alert"; the typed name and photo kind are kept.
- Playwright `create-visual-feedback.spec.ts` on the QA server: 6 of 6 pass. Two tests failed before the hydration wait was added. A click before hydration does nothing (the Get feedback click becomes a native form submit).

## Not verified
- A successful AI critique (no model in QA). The filled result was checked with saved fake entries only.
- Keyboard walk-through and screen reader reading of the new cards and checklists.
- Filled-state contrast of the cards and the sample text (theme tokens only, not measured).
- Phone widths of the open critique beyond the overflow check.

## Shared requests
None.

## Open decisions for the owner
- White text on the primary green "Get feedback" button is below 4.5:1 (see 001 report). Left for the owner's decision on `--primary`.
- The form order is still kind, photo, name. On a desktop window of 768px, the retake fixes card sits below the fold. Moving the name field above the photo kind would fix that, but it changes the order new users see. Not changed.
- PROGRESS.md still shows 058 as [~]. Not edited by this agent.
