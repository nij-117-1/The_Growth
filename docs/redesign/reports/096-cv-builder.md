# 096 CV Builder (/work/career/cv)

Status: done.

## Goal
Help one person turn facts they already typed or recorded into a CV they can copy or download for a job application. No AI. Done when the CV is complete enough to copy and the person knows what is still missing.

## Is it achieving it
Partly. From the screenshots before the change: an empty form with no guidance on what is missing; a preview that showed raw Markdown (`# Your name`) under the form on phones; an empty "Work you can show" line with no place to add work; Copy and Download were active on an empty CV; unsaved typing was lost on leaving without warning.

## What changed
- "Before you apply" list above the form: what is still missing (name, contact, summary, one line of work or training, a skill marked "Can show", a ticked piece of work). Each item jumps to its field and focuses it, or links to the page that fixes it.
- Form split into three labelled groups: About you, Work and study, Work you can show. Labels unchanged.
- Work you can show: a real empty state with an example and a link to Get known. When work exists, a count "n of m ticked".
- Preview is a rendered CV (name, contact, summary, skills, experience, work, education), not raw Markdown. Beside the form on desktop (sticky), below it on phones. Copy and Download still copy the same Markdown text as before.
- A blank CV previews a labelled example ("Example, not your CV"). Copy and Download are disabled until there is something to copy.
- Unsaved-changes note ("Unsaved changes. Save to keep them.") and a browser warning when leaving with unsaved changes. Save is always enabled (an earlier version disabled it when clean, which blocked re-saving the same text; fixed). In-app navigation does not show the warning.
- "Go to the preview" link; a plain-text box for pasting is collapsed.
- New pure helpers in `features/career/lib/cv-view.ts` with `cv-view.test.ts` (7 tests, passing). `cvMarkdown` in `board.ts` is unchanged, so its tests still pass (8 of 8).

## What I verified
- Type check: `npx tsc --noEmit -p .` from webui, no output (no errors anywhere).
- Pure tests: `cv-view.test.ts` 7/7, `cv.test.ts` 8/8.
- Screenshots as qa096 at 1366 and 390, light and dark, blank and filled (fake Get known entries and a fake skill, removed afterwards). No sideways overflow, no console errors.
- Filled state: ticked work appears in the preview, the checklist clears, Save state changes as expected.
- Spec `work-career-cv.spec.ts` updated to qa096 and the new screen: 6 of 6 pass (final run, 1.5 min, `--workers=1`). Earlier runs had a failure caused by my own Save-disabled rule, since fixed.
- Save-enabled change was made after the screenshots; it only affects the Save button's disabled state, and the spec run covers it. Screenshots were not retaken for that change.

## What I did not verify
- Keyboard walk-through and screen reader on the new checklist and preview (only code and focus check in spec).
- Copy to clipboard and the .md download in a real browser (only the buttons' presence is checked).
- Contrast of the muted text on the example badge, not measured (uses existing theme tokens).
- Long CVs (near the 3000-character limit) on a phone.
- Real user data: none touched. The QA account qa096 now holds one CV and a few test records from my spec run; the fake Get known entries I added for the filled-state check were removed.

## Changes to other things
- None outside the CV folder, feature components, lib and spec. `CareerShell` (shared with the board and chooser) is unchanged.

## Shared requests
None.

## Open decisions for the owner
- In-app links do not trigger the unsaved-changes warning. Adding that needs a shared navigation hook, so it was not done here.
