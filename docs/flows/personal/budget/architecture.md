# Budget: architecture

## Parts

- **Route page** `webui/src/app/(authenticated)/personal/budget/page.tsx` (server, `force-dynamic`): checks the session, reads the budget (falls back to an error message), works out the current month from the device day, and renders the shell and the sheet.
- **Money shell** `webui/src/features/money/components/MoneyShell.tsx`: the heading, the intro, the four money tabs, and the money note at the foot. Shared with the other money pages.
- **Sheet** `components/BudgetSheet.tsx`: the month picker, the money in and money out lines, the save, copy and delete actions, and the message line.
- **Summary** `components/BudgetSummary.tsx`: the month's totals and the "Where the money goes" bars. Read only.
- **Saved months** `components/SavedMonths.tsx`: the list of saved months with what was left. Choosing one opens it.
- **Server actions** `webui/src/features/money/actions.ts`: `saveMonthAction`, `deleteMonthAction`, and the activity-log updates.
- **Store** `webui/src/features/money/lib/store.ts`: `readBudget` and `updateBudget` on the per-user file.
- **Rules** `webui/src/features/money/lib/budget.ts` (pure, client-safe): the schemas and limits, the totals (in cents to avoid rounding drift), the month label, the month summaries, the shares, the check for unsaved edits, and the normaliser.
- **Shared two-tap button** `webui/src/features/path/map/components/TwoTapButton.tsx`: the delete guard.

## Server and browser split

- The **server** checks the month and every line (schemas), writes the whole month in one locked update, and records the activity entry.
- The **browser** keeps unsaved rows per month while the page is open, computes the totals as the person types, and shows the server's message after each save or delete.
- Why it matters: the totals shown while typing come from the browser, but the saved totals are recomputed from stored lines each time the page is read.

## Request path

```
Open /personal/budget
  → server: validateIdentity → readBudget (on error: message, no sheet)
  → device day → current month "YYYY-MM"
  → BudgetSheet(budget, thisMonth)

Save this month
  → BudgetSheet.save → linesOf (drops lines with no amount, trims labels)
  → saveMonthAction(month, lines) (server)
      → validateIdentity → MonthSchema + LinesSchema
      → updateBudget (under the file lock): refuse a 37th month; otherwise set the month
      → lines present: recordActivity "money-budget:<month>"
        lines empty: removeActivity "money-budget:<month>"
      → revalidate /personal/budget
  → message "Saved." or the server's message
```

## Connections to other apps

- **Activity log** (`features/activity-log/lib/store.ts`): entry key `money-budget:<month>`, label "Monthly money check", area "life", source "tools", proof "self". See [Activity log](../activity-log/README.md).
- **Calculators**: the "Add this to My budget" link opens this page. No data is shared. See [Money calculators](../money-calculators/README.md).
- **Path map**: `addMoneyPathAction` (in `actions.ts`) can add a "Look after my money" path to the person's paths. It does not read the budget. See [Path map](../path-map/README.md).
- **Trip checklist**: no data connection; the checklist mentions budgeting in words only.

## AI and external calls

- No AI model is called and no external service is called.
- The sheet's note says the budget is stored with the account and is not sent to the AI.
- The money note on every money page says the content is general information, not financial, tax or legal advice.
- eu-compliance-review: personal financial data is stored (names and amounts). It is not sent to a model or a third party. Review retention and export before adding any of those.
