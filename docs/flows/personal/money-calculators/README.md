# Money calculators

## Summary

Money calculators is a page with three small sums: **Debts** (which debt to clear first and what each order costs), **Loan** (what a loan costs each month and in total), and **Savings** (how savings grow with regular payments and a yearly fee). The app does the sums in code, not with AI. **Nothing on this page is saved.**

## Where it is reached

- Navigation: Personal, Tools group, as "Money Calculators" (`webui/src/features/navigation/lib/app-categories.ts`). The money tabs show it as "Calculators".
- URL: `/personal/calculators` (route file `webui/src/app/(authenticated)/personal/calculators/page.tsx`; the group folder is not in the URL).
- Money tabs (shared header): "Start", "Practice month", "Calculators", "My budget".
- Redirect from an old address: `/money/calculators/...` goes to `/personal/calculators/...` (`webui/next.config`, and `MOVED_ADDRESSES`).

## Sub-apps, tabs, and modes

- **Debts**: which debt first, with two orders compared (highest rate first, smallest balance first). Shares nothing with the other tabs.
- **Loan**: the monthly payment and total cost of a loan.
- **Savings**: growth with monthly payments and a yearly fee.

The three sums are tabs on one page. Typed numbers are kept when switching tabs, because the panels stay mounted and are only hidden.

## Access

- The page calls `validateIdentity()` only to require a signed-in user. It reads no data.
- No server action exists for this page.

## Exits and outcomes

- Each sum shows a result. The result can be used by typing it into My budget.
- "Add this to My budget" links to `/personal/budget`. Nothing is copied.
- When the debts never clear, the page suggests free debt advice from an official or charity service.
- No AI is used. No data is sent anywhere.

## Open questions

- The nav label is "Money Calculators" and the page title is "Calculators". Which one is intended is not decided in these files.
- Lender rules, fees and rounding differ; the page says so but does not model them.
- Layout at phone widths was checked by reading classes only.

## Index

- [architecture.md](architecture.md): parts, the browser-only sums, connections.
- [flow.md](flow.md): the page, the three sums, and exact on-screen text.
- [design.md](design.md): layout, patterns, colour roles, interaction rules.
- [data.md](data.md): nothing is stored; what is kept in the browser while typing.
- [requirements.md](requirements.md): numbered requirements.

Related apps: [Budget](../budget/README.md), [Path map](../path-map/README.md) (money goals).

Architecture reference: [webui architecture](../../../webui/architecture.md).
