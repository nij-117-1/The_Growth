# Budget: requirements

Status key: **Built**, **Partial**, **Not built**, **Unknown**.

## Functional

- **BUDGET-FR-01: One month on one sheet.** Built.
  - Acceptance: a month picked in "Month" shows its lines, or the starter lines when nothing is saved.
  - Source: `webui/src/features/money/components/BudgetSheet.tsx`, `lib/budget.ts`.
- **BUDGET-FR-02: Names and amounts only.** Built.
  - Acceptance: the sheet has only a name and an amount per line, and no bank or account field.
  - Source: `BudgetSheet.tsx`, `lib/budget.ts` (`LineSchema`).
- **BUDGET-FR-03: Totals and what is left.** Built.
  - Acceptance: money in, money out and left are shown, and update as the person types. Left is money in minus money out.
  - Source: `BudgetSummary.tsx`, `lib/budget.ts` (`totals`, rounding to cents).
- **BUDGET-FR-04: Where the money goes.** Built.
  - Acceptance: each money-out line with an amount shows its share of the money out as a whole percent.
  - Source: `BudgetSummary.tsx`, `lib/budget.ts` (`outgoingShares`).
- **BUDGET-FR-05: Save a month.** Built.
  - Acceptance: "Save this month" saves the lines. "Saved." appears. The month then appears under "Saved months".
  - Source: `BudgetSheet.tsx` (`save`), `actions.ts` (`saveMonthAction`).
- **BUDGET-FR-06: Saved months list.** Built.
  - Acceptance: every saved month is listed newest first with the amount left; choosing one opens it.
  - Source: `SavedMonths.tsx`, `lib/budget.ts` (`monthSummaries`).
- **BUDGET-FR-07: Copy the last saved month.** Built.
  - Acceptance: with no typing in the sheet, "Copy {Month Year} into this month" fills the rows from the latest saved month; nothing is saved until "Save this month".
  - Source: `BudgetSheet.tsx` (`copyLatest`).
- **BUDGET-FR-08: Delete a month.** Built.
  - Acceptance: two taps ("Tap again to delete the sheet for {Month Year}") remove that month only.
  - Source: `BudgetSheet.tsx` (`remove`), `actions.ts` (`deleteMonthAction`).
- **BUDGET-FR-09: Limits.** Built.
  - Acceptance: 60 lines a month, 36 months; a 37th month is refused with "You can keep 36 months. Delete an old one first."
  - Source: `lib/budget.ts` (`BUDGET_LIMITS`), `actions.ts`.
- **BUDGET-FR-10: Activity log credit.** Built.
  - Acceptance: a saved month with lines records "Monthly money check"; an emptied or deleted month removes it.
  - Source: `actions.ts` (`recordActivity`, `removeActivity`).
- **BUDGET-FR-11: Unsaved typing survives switching months.** Built.
  - Acceptance: typing in one month is still there after switching to another month and back, while the page stays open.
  - Source: `BudgetSheet.tsx` (`drafts`).
- **BUDGET-FR-12: Owner only, no AI, no bank link.** Built.
  - Acceptance: the save and delete actions take the owner from the session; no model or bank call exists in these files.
  - Source: `actions.ts`, `store.ts`, `BudgetSheet.tsx` (privacy note).

## Non-functional

- **BUDGET-NFR-01: Failed saves keep the typing.** Built.
  - Acceptance: "That could not be saved. What you typed is still here, so try again." is shown and nothing is lost.
  - Source: `actions.ts` (`FAILED`), `BudgetSheet.tsx`.
- **BUDGET-NFR-02: Unreadable budget is not overwritten.** Built.
  - Acceptance: when the budget cannot be read, the sheet is not shown.
  - Source: `personal/budget/page.tsx`.
- **BUDGET-NFR-03: Accessibility.** Built.
  - Acceptance: every field has a label; totals are announced in a status line; errors use `role="alert"`.
  - Source: `BudgetSheet.tsx`, `BudgetSummary.tsx`.
- **BUDGET-NFR-04: Language.** Built (English).

## Open questions

- Currency: no currency symbol or setting was found. Status Unknown.
- Export inclusion not traced.
- The 36-month limit is a code limit; its product meaning is not stated.
