# Budget: data

## Stored records

One file: **money.budget**, stored as `money.budget.json` in the person's folder in the app data folder (`DATA_DIR/user-data/<username>/`). The namespace is set in `webui/src/features/money/lib/store.ts` (`NAMESPACE = "money.budget"`).

- **Owner key**: the username from the session.
- **Write frequency**: on each "Save this month" and each "Delete this month". Typing is not saved until the person saves.
- **Shape**: one object. Its keys are months in `YYYY-MM` form. Each key holds the list of lines for that month.

### Month

- Key: `YYYY-MM` (for example `2027-01`). The month must be 01 to 12. Set by the person (picked in the "Month" field).
- Value: a list of up to 60 lines (`BUDGET_LIMITS.lines`).
- At most 36 months are kept (`BUDGET_LIMITS.months`). A 37th month is refused until one is deleted.

### Line

- `kind` (one of `in`, `out`, required): "in" is money in; "out" is money out. Set by the person.
- `label` (text, required): the name of the line. 1 to 60 characters after trimming. Set by the person.
- `amount` (number, required): 0 or more, at most 1000000000. Set by the person. Lines with no amount are not saved.

## Example (made-up values)

```
Example: money.budget.json
"2027-01":
  - kind: "in"
    label: "Pay"              (example)
    amount: 1200
  - kind: "out"
    label: "Rent"
    amount: 500
  - kind: "out"
    label: "Food"
    amount: 200
```

The summary for this example is: money in 1200, money out 700, left 500.

## Lifecycle

- **Created**: the first time a month is saved. Nothing is created on page open.
- **Changed**: a month is replaced as a whole on each save. The saved lines are the ones on screen, trimmed, with empty-amount lines left out.
- **Deleted**: "Delete this month" removes that month key. Other months are not changed.
- **Emptied**: the sheet refuses to save a month with no amounts ("Add at least one amount first."), so the page does not empty a month. If the server receives an empty list, it keeps the month key with no lines and removes that month's activity entry.
- **Activity log**: a "Monthly money check" entry (key `money-budget:<YYYY-MM>`) is kept while the month has lines and is removed when the month is emptied or deleted.
- **Exported**: no export action was found in this app. Whether the account export includes this file is not traced.
- **Old or damaged records**: every read normalises the file. A month key that is not `YYYY-MM`, or a line that fails the checks, is dropped. Months beyond 36 are not cut off on read, only refused on add.

## Links to other apps' data

- **Activity log**: receives the "Monthly money check" entry. See [Activity log](../activity-log/README.md).
- **Calculators**: do not read or write this file. See [Money calculators](../money-calculators/README.md).
- **Path map**: the "Look after my money" path is stored in the paths file, not here. See [Path map](../path-map/README.md).
