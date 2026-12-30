# 097 Choose a skill (/work/career/choose)

Status: done. Adopted design (design-lab, 2026-12-30) in `features/career/components/Chooser.tsx`.

## Goal
A person who is not sure what to learn picks a few things they enjoy and their time and budget, and sees three skills to try for one week. Nothing is saved, and the page sends nothing to a model.

## Was it achieving it?
Partly. The form worked, but:
- The person had to tick answers and then press "Show three to try" before seeing anything.
- Results vanished on any change, so every edit meant another press.
- The ideas gave no reason for being shown, so the ranking looked arbitrary.
- The first screen was one long single column, with the results pushed below the fold on phones.
- "Add the job to my board" only linked to the job board. It added nothing.
- The demand and pay links were always open, so the page carried a long block of links for a quick choice.

## What changed
- Results update as the answers change. No submit button.
- Each idea lists its reasons: "You picked Computers", "Fits your 3 hours a week", "No materials needed".
- "Not this one" swaps an idea for the next best one. "Show the N set aside again" undoes it. "Start over" resets all answers.
- With no interest ticked, the empty state shows a real example, computed from the same rules.
- Desktop: answers in a side column, ideas beside them. Phone: answers first (interests in two columns), then ideas.
- The demand and pay section is a collapsed `<details>` with a Show/Hide cue. The link now reads "Open the job board" to match what it does.
- New pure logic: `features/career/lib/chooser-view.ts` (`pickIdeas`, `reasonsFor`) with `chooser-view.test.ts`.
- `lib/chooser.ts`: added `rankOptions` (the ranking, unchanged). `choose` is now `rankOptions(...).slice(0, 3)`, same results.
- Spec `test_setup/e2e/specs/work-career-choose.spec.ts` updated to the new screen (8 tests).

## Decisions I made (redirect if you want otherwise)
- Removed the "Show three to try" button. This drops the old "no suggestions until submitted" behaviour.
- Renamed the job board link. The old label implied something was saved.
- Set-aside ideas stay set aside across answer changes until "Show ... again" or "Start over".

## Verified
- TypeScript: `tsc --noEmit` exit 0, no errors in `features/career` or `work/career`.
- Node tests: `chooser-view.test.ts` 7 of 7; `chooser.test.ts` 11, `career.test.ts` 5, `career-rules.test.ts` 15, all pass.
- Playwright `work-career-choose.spec.ts` on the QA server: 8 of 8 pass on rerun. The first run failed at sign-in (`signIn`, same flake as 001), not in the page.
- Screenshots at 1366 and 390, light and dark, before and after, and a filled state with picks and a set-aside idea. No sideways overflow, no console errors.
- Interaction script (QA account qa097), both widths: answers update the ideas, Not this one swaps, show-again restores, spend toggles costly ideas, Start over resets, the focused checkbox has `:focus-visible`.

## Not verified
- Measured contrast of muted text and the reason chips on the card background (read from the screenshots only).
- Screen reader behaviour, and a full keyboard walk-through (only checkbox focus was checked).
- Tablet widths between 390 and 1366.
- Lint (not asked for by AGENTS.md).
- Real user data: the page stores nothing and has no model call, so QA with fake data is the same as real use.

## Shared requests
None. `CareerShell` (its h1, intro and tab row) is shared with the Job board and CV pages, so I left it alone. The page title block therefore is not `PageHeader`.

## Open decision for the owner
- Confirm the three decisions above (no submit button, renamed job board link, set-aside ideas persisting). Each is one small edit to undo.
- The white-on-primary contrast question from 001 does not apply here: the page no longer has a primary-coloured button.
