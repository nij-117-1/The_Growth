# 134 Money Calculators (/personal/calculators)

Goal: a person types a few numbers and sees, in plain sums, what a debt payoff, a loan or savings plan costs, with nothing saved. Achieved: partly. The sums were right, but all three forms stacked in one long column (about 1,000px of debt form on a phone before the loan), results were small status lines, and the two debt orders were compared without saying which to pick.

## What was wrong
- Three forms at once. On a phone the result of a sum was often a full screen below its inputs.
- Results were plain text in a status line, not the first thing read.
- Debt rows had two inputs labelled "Still owed" and "Yearly interest %" with no debt name in the label, which is ambiguous for screen readers.
- Empty debt form with no example to start from.
- The two orders were shown without saying what the difference means.
- A negative number was silently counted as 0.

## What changed
- One sum at a time, chosen by a three-button switch (Debts, Loan, Savings). Each panel stays mounted, so typed numbers survive a switch.
- Result panel beside the inputs on desktop, straight after them on a phone, with the main number first.
- Debts: each debt is a fieldset ("Debt 1", "Debt 2"); the name is optional and defaults as before.
- "Try example numbers" appears only while no balance is typed. It fills two example debts and an extra 50 a month (only if the extra is still 0), so the two orders differ.
- Comparison sentence ("Highest interest rate first saves X in interest") and the two orders in cards.
- Next step on each result: "Add this to My budget" (link to /personal/budget). Nothing is sent or saved.
- Negative numbers show "Enter 0 or more. Negative numbers are counted as 0." with aria-invalid.
- `features/money/lib/calc.ts`: added `orderSaving` and `growthGap` (pure); tests added to `calc.test.ts`.
- Spec `personal-calculators.spec.ts` rewritten for the new screen (8 tests).
- Unchanged: `calc.ts` sums, the `MoneyShell` (shared), the page route and metadata, the "nothing is saved" notes, and the AI-free note.
- Removed: nothing. Behaviour change: the three sums are no longer all visible at once; each is one tap away.

## Verified
- `npx tsc --noEmit -p .` in webui: 0 errors.
- `calc.test.ts` with jiti: 21 of 21 pass (3 new).
- Playwright `personal-calculators.spec.ts` on the QA server: 8 tests. Run 3 passed 6 of 8; the 2 failures were at sign-in ("/login" after submit). Rerunning those two passed. So all 8 passed across runs, not in one clean run.
- Screenshots at 1366 and 390, light; dark at 390 and 1366 before the last small tweaks. No sideways scrolling, no console errors.
- Scripted QA (qa134): empty state example, filled results, loan with 0 months, negative hint, panel switch keeps typed values, Tab reaches the switch with a visible focus ring. Phone tap targets: all 44px except the shared "Skip to content" link.

## Not verified
- Screen reader reading order; keyboard walk through all controls.
- Contrast of the selected and hover state (the light theme uses the shared cyan `--accent`); not measured.
- Dark mode after the last two small changes; tablet widths.
- Currency: the app shows numbers without a currency symbol, as before.

## Shared requests
- `MoneyShell` tab row: four tabs wrap to two lines on a phone. It is shared with Budget and Practice, so it was not changed.
- Shared layout: the "Skip to content" link is under 44px on phones.

## Open decision for the owner
- The selected and hover fill uses the shared cyan `--accent` in light theme, as the Money tabs do. Keep it, or switch to a calmer fill for all Money tabs?

## Note on the run
During the spec runs the spec file on disk was swapped at least once to the original (HEAD) content, while my edits in `Calculators.tsx` and `calc.ts` stayed intact. I restored nothing with git. The final spec file is my version (md5 a2bb9785…), with a backup in `/tmp/opencode/qa/work/qa134/`. The owner may want to check who writes `test_setup/e2e/specs/personal-calculators.spec.ts`.
