# 135 Decision journal (/personal/decisions)

## Goal
Help a person write down a real choice and what they expect, then come back on the check date and say what happened. The point is to learn how well their guesses hold up. Users: anyone using the Mind Gym think area. Private, no AI.

Is it achieving it: Partly. Writing and saving worked, and due checks could be recorded. But the write form led with four equal-weight boxes, the decisions due to check sat below the form on phones, the empty state was one grey sentence with no example, and nothing showed how the person's guesses were turning out.

## What was wrong
- The form showed all four text boxes at the same weight, so the required parts were not clear and the page felt long.
- "Ready to check" came after the form on phones, so the thing that needed doing was hard to find.
- The check form sat inside every due card, making those cards heavy.
- The empty state was one faint sentence with no example to act on.
- No view of progress: a checked decision looked like any other card, and there was no sense of how the person's sureness matched outcomes.
- The page used a bare h1 instead of the shared PageHeader.

## What changed
- Write form: the choice, expectation, confidence and check date come first. The two optional fields (other options, what could go wrong) sit behind a disclosure. Confidence chips are a 3-by-2 grid on phones (no lone "99%" on its own row). Labels unchanged.
- Decisions are grouped: Ready to check (earliest first, check form open), Waiting for their date, Checked (most recent first, with the outcome shown on a muted panel).
- On phones, Ready to check sits above the form when there is something due.
- Saving a check shows "Check saved. It moved to Checked." in a status line.
- Empty state (EmptyState) shows a real example and a "Use this example" button. It fills the form and focuses the first field; it does not save.
- Calibration panel, after 3 checked decisions: counts of as-expected, partly and not-as-expected, plus how often the "90% or more sure" decisions went as expected. It says "Small numbers. Use this to notice patterns, not to judge yourself."
- Page header uses PageHeader (icon, same size and divider as other apps).
- New pure logic: `features/gym/decisions/lib/sections.ts` (grouping and calibration), tested in `sections.test.ts`.
- Adopted design comment added above `Journal` in `components/Journal.tsx`.
- Split for size: `DecisionForm.tsx`, `DecisionCard.tsx`, `ReviewForm.tsx`, `Calibration.tsx`.

Nothing removed. Every field, action and label stays. Stored format unchanged (`gym.decisions`, scoped to the user). The check-date field still cannot be earlier than today, as before.

## Verified
- Type check: `npx tsc --noEmit -p .` from webui/ exits 0 with no output.
- Unit tests: `sections.test.ts` 4 of 4; `decisions.test.ts` 1 of 1; `decisions-states.test.ts` 4 of 4.
- Screenshots on the QA server (qa135): empty, filled (5 decisions), and one due item. Each at 1366 and 390, light and dark. No sideways overflow, no console errors.
- Interaction through the UI on qa135: example button fills and focuses; add works (form clears, saved); check moves a card to Checked with the status line; two-tap delete removes the card and the stored item.
- Spec `test_setup/e2e/specs/personal-decisions.spec.ts` updated for the new copy, the disclosure, and the example button. Unique choice text per run. Best run: 3 passed, 2 skipped (the shared account has data, so the empty state and example button cannot be shown), 1 failed at sign-in. Other runs failed on sign-in redirect or on save latency. The QA server was under heavy shared load (load average about 17), so these failures look like timing, not the page. Not a clean full pass.

## Not verified
- The empty-state and example-button tests in the spec: they skip on the shared account. They were checked by hand on qa135 only.
- Keyboard walk-through and screen reader reading of the disclosures, check forms and calibration text.
- Contrast of the muted result panel and the muted text was not measured.
- Error state on screen (needs a server failure).
- `actions.test.ts` could not run with the plain jiti command (`Cannot find module 'server-only'`), a known issue for server modules.
- Phone at 320px width.

## Shared requests
None. `features/gym/progress/components/ConfirmButton.tsx` is reused as is. `features/common/components/states.tsx` and `page-header.tsx` are used as they are.

## Open decisions for the owner
- Should a check date be allowed in the past? It is blocked now (the date field has min today), so a decision made late cannot be recorded as due. Changing that is a small behaviour change.
- The calibration threshold is 3 checked decisions and "very sure" means 90% or more. Both are guesses; say if you want different numbers.
- The shared e2e account keeps accumulating test decisions from every spec run. The spec now uses unique text, but the count still grows.

## Re-run (2026-12-30)
- Spec now signs in as qa135, because e246 is not on the QA server. Empty account: 6 of 6 passed, so the empty-state and example tests ran. Second run: 4 passed, 2 skipped as designed (data exists).
- Unit tests: sections 4 of 4, decisions 1 of 1, decisions-states 4 of 4. `npx tsc --noEmit -p .` exits 0.
- Contrast: muted text on the card is 5.10:1 (light). Primary buttons have the same white-on-green issue as 132 (3.05:1).
- qa135 now keeps the fake decisions the spec saves.
- Not verified: keyboard, screen reader, error state, 320px phone, and `actions.test.ts` (server-only).
