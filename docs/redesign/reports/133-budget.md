# 133 Budget (/personal/budget)

Goal: one person sees one month of money in and out, knows at a glance whether they are ahead, and saves the month in under a minute. Revisiting a month, or starting a new one, should not mean retyping.

Verdict on today's page: Partly. The sum is right and saving works, but the totals sit below a long list (off-screen on phones), a month's typing was lost when switching months, names were cut off on phones ("Phone and inter"), there was no history to see progress, and a new month started blank.

## What changed
- Summary first: month, money in, money out, left, and a "Where the money goes" share bar for each money-out line. Above the lines on phones, beside them on desktop (`lg` and up).
- Saved months list with what was left for each, newest first. Choosing one opens that sheet. Empty state gives a real example.
- "Copy {last month} into this month" when the current month has no amounts yet. Copies names and amounts, unsaved, so the person checks them before saving.
- Unsaved typing is kept per month when switching months. "Changes not saved yet." shows while there are unsaved edits.
- Phone rows: the name takes a full row, the amount and remove button sit below, so names are not cut off.
- Empty month: a note says what to type, with an example.
- Pure logic added to `features/money/lib/budget.ts`: `monthLabel`, `monthSummaries`, `outgoingShares`, `sameLines`.
- New components: `BudgetSummary.tsx`, `SavedMonths.tsx`. `BudgetSheet.tsx` rewritten; its top comment is the "Adopted design" note.
- Spec `test_setup/e2e/specs/personal-budget.spec.ts`: exact "Month" label match (the new "Saved months" heading also matched), a hydration wait before typing, longer waits for saves, plus one test for the saved-months list. Shared `session.ts` is not changed.

Unchanged: server actions, stored data format (`money.budget`), saved-activity credits, the two-tap delete, the warning text, every label the spec used, `page.tsx`, and the shared `MoneyShell`.

## Verified
- `budget.test.ts` with `node:test`: 10 of 10 pass (new cases for month order, label, shares, zero-spend, sameLines).
- `npx tsc --noEmit -p .` from `webui/`: no errors (re-run after the last edits).
- QA account qa133, 1366 and 390 wide, light and dark: no sideways scrolling, no console or page errors.
- Filled states seen on screen: totals, share bars, saved list, selected month, empty month note.
- Scripted flow (Playwright on qa133): reset via two-tap delete, save two months, copy the latest into the current month, switch months and keep a typed draft, open a month from the list, over-spend warning. All pass.
- Phone: every visible button and input is 44px or taller.
- Spec `personal-budget.spec.ts` (updated): on the shared QA server (load average about 17) the last runs passed 3 of 6, and the failures were timeouts (page never idle, a save still "Saving the month" after 45s, a navigation aborted). The earlier runs also hit a sign-in race, which the spec now avoids with a local sign-in that waits for hydration. No failing assertion was about budget content. Rerun the spec on a quieter server before relying on it.

## Not verified
- Screen reader walk-through and a full keyboard-only pass (only Playwright focus and clicks were used).
- Contrast was checked by eye, not measured. The selected list row uses `bg-muted`.
- Reduced motion: the only motion is the share bar, which has no transition.
- Very long lists (many saved months, 36 max) were not seen with data.

## Shared requests
- `MoneyShell` puts its own `h1` and intro rather than `PageHeader`. Left alone, as it is shared with the other money pages.

## Open decision for the owner
- Copy last month copies the amounts as well as the names. If you want only names, it is a one-line change.
- "Left" with a negative value shows a minus sign and a red colour. This follows the existing warning text.

## Re-run (2026-12-30)
- Spec now signs in as qa133, because e244 is not on the QA server. One expectation was wrong: the delete confirm names the month ("March 2031"), not the field value "2031-03". Fixed in the spec. Two runs: 6 of 6 passed both times.
- Unit tests: budget.test.ts 10 of 10. `npx tsc --noEmit -p .` exits 0.
- Contrast, measured from the light tokens: muted text on the card is 5.10:1, on the background 4.85:1, and on a full `bg-muted` 3.59:1, which fails 4.5:1. Do not put muted text on a full `bg-muted`.
- Not verified: keyboard-only and screen reader walk-through, and very long saved-month lists.
