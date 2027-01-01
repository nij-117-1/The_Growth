# Decision journal: data

## Stored records

One file: **gym.decisions**, stored as `gym.decisions.json` in the person's folder in the app data folder (`DATA_DIR/user-data/<username>/`). The namespace is set in `webui/src/features/gym/decisions/lib/store.ts` (`NAMESPACE = "gym.decisions"`).

- **Owner key**: the username from the session.
- **Write frequency**: on each save decision, each check, and each delete.
- **Shape**: a list of decisions, newest first (new ones are added at the top). At most 200 (`DECISION_LIMIT`).

### Decision

- `id` (text, required): unique id made in the browser (a random id). The server accepts 8 to 64 characters of lower-case letters, digits and dashes. Set by the app.
- `createdAt` (text, ISO date-time, required): when it was saved. Set by the app.
- `choice` (text, required): what the person is deciding and what they chose. Up to 1000 characters, trimmed. Set by the person.
- `options` (text, optional): other options the person had. Up to 1000 characters. Set by the person.
- `expect` (text, required): what the person expects to happen by the check date. Up to 1000 characters. Set by the person.
- `risk` (text, optional): "Imagine it went badly. What was the reason?" Up to 1000 characters. Set by the person.
- `sure` (whole number, required): how sure the person is. The page offers 50, 60, 70, 80, 90 and 99. The server accepts any whole number from 50 to 99. Set by the person.
- `followUp` (text `YYYY-MM-DD`, required): the check date, a real calendar date. Set by the person. The form does not allow a date before today.
- `result` (null, or an object, required): null until checked. Set by the person when they check.
  - `at` (text, ISO date-time): when it was checked. Set by the app.
  - `what` (text, up to 1000 characters): what really happened. Set by the person.
  - `outcome` (one of `yes`, `partly`, `no`): shown as "As I expected", "Partly" and "Not as I expected". Set by the person.

Derived in the browser (not stored):

- **Ready to check**: no result, and the check date is today or earlier.
- **Waiting**: no result, and the check date is later than today.
- **Checked**: has a result.

## Example (made-up values)

```
Example: gym.decisions.json (list, newest first)
  - id: "3f9a2c10-example-1"          (made-up)
    createdAt: "2026-12-20T09:00:00.000Z"
    choice: "I take the evening course, not the weekend one."   (example text)
    options: "Weekend course; wait three months."
    expect: "I attend at least 3 of the first 4 classes."
    risk: "Work ran late on class days."
    sure: 70
    followUp: "2027-01-20"
    result:
      at: "2027-01-21T08:00:00.000Z"
      what: "I attended 3 of 4 classes."
      outcome: "yes"
```

## Lifecycle

- **Created**: on save. The decision is added at the top of the list. Saving the same id twice does not add a second copy.
- **Changed**: a check sets `result`. A second check replaces the first result (open question).
- **Deleted**: a delete removes the decision from the list and removes its two activity entries.
- **Limit**: at 200 decisions the server refuses a new one until one is deleted. Decisions are not cut off on read beyond the first 200.
- **Exported**: no export action was found in this app. Whether the account export includes this file is not traced.
- **Old or damaged records**: every read drops an entry that lacks an id, a choice, an expectation, or a valid check date.

## Activity log entries (not in this file)

- "Decision written down" with key `gym:decision:<id>`, area "mind", source "gym", proof "self".
- "Decision checked" with key `gym:decision-check:<id>`, area "mind", source "gym", proof "self".

## Links to other apps' data

- **Activity log**: receives the two entries above. See [Activity log](../activity-log/README.md).
- **No other app** reads this file.
