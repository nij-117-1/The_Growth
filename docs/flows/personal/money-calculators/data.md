# Money calculators: data

## Stored records

**None.** This page does not read or write any file, database table or user-data namespace. The person's typed numbers live only in the browser while the page is open; they are lost on reload.

- **Owner key**: not used. The page checks only that someone is signed in.
- **Write frequency**: never.
- **Export and delete**: nothing to export or delete for this page.

## What is kept in the browser while the page is open

These values live in the page's memory and are not saved:

- **Savings**: already saved; added each month; yearly rate (%); years; yearly fee (%).
- **Loan**: amount borrowed; yearly interest (%); months to repay.
- **Debts**: for each debt (up to 8): name (optional, up to 40 characters), still owed, yearly interest (%), minimum a month. And the extra payment each month.

Each value is a text field. It is turned into a number for the sum. Values are kept while the person switches between the three sums.

## Example (made-up values, in memory only)

```
Debts (example, typed in memory)
  Debt 1: name "Example card", still owed 1000, yearly interest 20, minimum 50
  Debt 2: name "Example loan", still owed 500,  yearly interest 5,  minimum 25
  Extra each month: 50
Result: highest rate first and smallest balance first, each with months and interest
```

## Lifecycle

- **Created**: not applicable.
- **Changed**: as the person types, in memory.
- **Deleted**: when the page is closed or reloaded, the values are gone.

## Links to other apps' data

- **My budget**: linked only ("Add this to My budget"). This page writes nothing there. See [Budget](../budget/README.md).
