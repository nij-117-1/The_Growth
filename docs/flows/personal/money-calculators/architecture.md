# Money calculators: architecture

## Parts

- **Route page** `webui/src/app/(authenticated)/personal/calculators/page.tsx` (server): checks the session and renders the shell and the calculator component. It has no data to read.
- **Money shell** `webui/src/features/money/components/MoneyShell.tsx`: heading, intro, money tabs, and the money note. Shared with the budget and other money pages.
- **Calculators component** `webui/src/features/money/components/Calculators.tsx` (client): the three-way switch, the three panels, the fields, the results, and the "Add this to My budget" link.
- **Sums** `webui/src/features/money/lib/calc.ts` (pure, client-safe): `growth` (savings), `loan` (repayments), `payoff` (debts in one of two orders), `orderSaving` (interest difference between the two orders), `growthGap` (growth above what was paid in).

## Server and browser split

- The **server** only checks that someone is signed in. It does not store or read anything for this page.
- The **browser** does every sum. Numbers are typed into fields and are never sent back to the server.
- Why it matters: nothing typed on this page reaches the server, so there is nothing to save, export or delete.

## Request path

```
Open /personal/calculators
  → server: validateIdentity (session check only) → render shell + Calculators

Type numbers
  → browser: clamp the numbers (for example negative → 0, caps per field)
  → calc.ts sum runs on every change → result shown in the result panel
```

There is no save step.

## Connections to other apps

- **My budget** (`/personal/budget`): only a link ("Add this to My budget"). See [Budget](../budget/README.md).
- **Money shell**: shares the header and tabs with the budget and practice pages.
- **Path map**: money goals are recognised there as money topics (`features/money/lib/topics.ts`), but the calculators do not read the paths. See [Path map](../path-map/README.md).

## AI and external calls

- No AI model is called. The page intro says so: "The sums are done by the app, not by AI."
- No external service is called and no data is sent.
- eu-compliance-review: not needed for this page, because nothing personal is stored or sent. The page asks the person not to type account numbers.
