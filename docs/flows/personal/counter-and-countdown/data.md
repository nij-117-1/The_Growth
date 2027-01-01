# Counter & Countdown: data

## Stored records

One file holds everything for this app: **tools-counters**, stored as `tools-counters.json` in the person's folder in the app data folder (`DATA_DIR/user-data/<username>/`, from `webui/src/features/user-data/lib/user-data-store.ts`). The namespace constant is `COUNTERS_NAMESPACE` in `webui/src/features/tools/counters/lib/counters.ts`.

- **Owner key**: the username from the session (`validateIdentity()`). The client never sends it.
- **Write frequency**: after every change (each +1 or −1, add, edit, delete, reset, and each start, pause or reset of a timer). Timers are also saved when they reach zero.

The whole document is one object:

- `counters`: list of counters (at most 50).
- `countdowns`: list of countdowns (at most 50).
- `timers`: saved timer state for each countdown, keyed by the countdown id.

### Counter

- `id` (text, required): unique id made in the browser.
- `name` (text, required): what is counted. At most 80 characters. Trimmed. Entered by the person.
- `target` (whole number, required): goal for the whole counter (no period) or for each period. From 1 to 100000. Set by the person.
- `count` (whole number, required): the running total, or the count in the current period. 0 or more. Set by the app (changed by the person's taps).
- `createdAt` (text, ISO date-time, required): when it was added. Set by the app.
- `period` (one of `none`, `daily`, `weekly`, `monthly`, required): how the count resets. Set by the person. Older records without this field become `none`.
- `periodKey` (text or null): the date key of the period that `count` belongs to. `YYYY-MM-DD`: the day for daily, the Monday for weekly, the first of the month for monthly. Null when `period` is `none`. Set by the app.
- `met` (list of date keys): past periods that reached the target. At most 400. Set by the app.

### Countdown

- `id` (text, required): unique id.
- `name` (text, required): at most 80 characters, trimmed. Set by the person.
- `durationSec` (whole number, required): length in seconds, above 0 and at most 359999 (99 h 59 min 59 s). Set by the person.
- `createdAt` (text, ISO date-time, required): set by the app.

### Timer (one per countdown, optional)

- `status` (one of `idle`, `running`, `paused`, `done`): set by the person's actions and by the clock.
- `remainingMs` (number, 0 or more, required): time left when not running.
- `endsAt` (number, epoch milliseconds, or null): when a running timer reaches zero. Null unless running or done.

## Example (made-up values)

```
Example: tools-counters.json
counters:
  - id: "c-1001"              (made-up)
    name: "Glasses of water"
    target: 8
    count: 5
    createdAt: "2026-12-01T07:30:00.000Z"
    period: "daily"
    periodKey: "2026-12-30"
    met: ["2026-12-28", "2026-12-29"]
countdowns:
  - id: "t-2002"
    name: "Focus"
    durationSec: 1500
    createdAt: "2026-12-30T09:00:00.000Z"
timers:
  "t-2002":
    status: "paused"
    remainingMs: 620000
    endsAt: null
```

## Lifecycle

- **Created**: when the person adds a counter or countdown. A timer record appears when the countdown is first started.
- **Changed**: on each tap, edit or timer action. Period counters are moved into the current period on load and before each change; a count from an earlier period is recorded in `met` if it reached the target, then reset to 0.
- **Deleted**: a counter is removed with its count. A countdown is removed with its timer record.
- **Exported**: no export action was found in this app. Whether the account export includes this file is not traced (open question).
- **Old or damaged records**: on every read and before every save the data is normalised. Items that do not parse are dropped silently. Counters and countdowns beyond 50 are cut off. `met` keeps the latest 400 keys.

## Links to other apps' data

- **Reminders** reads this file (`getAlertSourcesAction`) to find countdowns with an end time. It does not write this file. See [Reminders](../reminders/README.md).
- **Agent builder, habits agent** reads and writes this file under the same namespace. See [agents](../../agents/README.md).
