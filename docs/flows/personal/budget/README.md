# Budget

## Summary

The Budget is a private sheet for **one month at a time**. The person lists **money in** and **money out**, each as a named line with an amount. The app adds the totals, shows where the money out goes, and keeps each saved month in a list. It holds **names and amounts only**: no bank connection, no account or card numbers, and no AI.

## Where it is reached

- Navigation: Personal, Tools group, as "Budget" (`webui/src/features/navigation/lib/app-categories.ts`). The money tabs also list it.
- URL: `/personal/budget` (route file `webui/src/app/(authenticated)/personal/budget/page.tsx`; the group folder is not in the URL).
- Money tabs (shared header, `webui/src/features/money/components/MoneyShell.tsx`): "Start" (`/personal/money-first-step`), "Practice month" (`/money/practice`), "Calculators" (`/personal/calculators`), "My budget" (`/personal/budget`).
- Redirect from an old address: `/money/budget/...` goes to `/personal/budget/...` (`webui/next.config`, and `MOVED_ADDRESSES` in `app-categories.ts`).

## Sub-apps, tabs, and modes

- **My budget** (this app): the sheet, the summary and the saved months.
- **Calculators** is a separate app with its own folder; see [Money calculators](../money-calculators/README.md).
- **Practice month** and **Start** are other money pages, not part of this app.

The budget is one set of data for all skills, on purpose ("one budget for your money").

## Access

- The page calls `validateIdentity()` (`webui/src/features/identity/lib/auth-guard.ts`) and reads only that person's budget.
- Save and delete actions (`webui/src/features/money/actions.ts`) call `validateIdentity()` themselves.
- If the budget cannot be read, the page shows an error and does not show the sheet, so nothing can be overwritten.

## Exits and outcomes

- A saved month appears in "Saved months" with what was left.
- Saving a month with lines records a "Monthly money check" entry in the activity log. Deleting a month removes that entry.
- The Calculators page links to "Add this to My budget". Nothing is copied automatically.
- No AI is used. Nothing leaves the app.

## Open questions

- Amounts are shown as plain numbers. No currency symbol or currency setting was found in these files.
- The limits (60 lines a month, 36 months) are set in `features/money/lib/budget.ts`. Whether 36 months is enough for long use is a product question.
- Layout at phone widths was checked by reading classes only.

## Index

- [architecture.md](architecture.md): parts, request path, connections.
- [flow.md](flow.md): the page, steps, and exact on-screen text.
- [design.md](design.md): layout, patterns, colour roles, interaction rules.
- [data.md](data.md): stored records and fields.
- [requirements.md](requirements.md): numbered requirements.

Related apps: [Money calculators](../money-calculators/README.md), [Trip checklist](../trip-checklist/README.md), [Path map](../path-map/README.md) (a "Look after my money" path can be added there), [Activity log](../activity-log/README.md).

Architecture reference: [webui architecture](../../../webui/architecture.md).
