# Promise Land: data

## Stored records

One file: **promise-land**, stored as `promise-land.json` in the person's folder in the app data folder (`DATA_DIR/user-data/<username>/`). The namespace constant is `PROMISE_NAMESPACE` in `webui/src/features/promise-land/lib/promises.ts`.

- **Owner key**: the username from the session. Never sent by the client.
- **Write frequency**: on each add, edit, done or not-done, and delete.
- **Shape**: one object with a single list, `items`.

### Item

- `id` (text, required): unique id, made by `newId` from `features/tools/tasks/lib/ids.ts` when the item is created. Set by the app.
- `text` (text, required): what the goal or promise is. Trimmed, at most 300 characters. Set by the person.
- `kind` (one of `goal`, `promise`, required): "Goal" means something you aim for; "Promise" means something you have committed to. Set by the person. Any other stored value is read as `goal`.
- `dueDate` (text `YYYY-MM-DD`, or null): the local calendar day it is due. Optional. Set by the person. An invalid stored value is read as null.
- `completed` (true or false, required): whether it is done. Set by the person. Stored value other than `true` reads as false.
- `completedAt` (text, ISO date-time, or null): when it was marked done. Set by the app.
- `createdAt` (text, ISO date-time, required): set by the app.
- `updatedAt` (text, ISO date-time, required): set by the app when the item changes.

## Example (made-up values)

```
Example: promise-land.json
items:
  - id: "1767000000000"
    text: "Walk 20 minutes after lunch"   (example text)
    kind: "goal"
    dueDate: "2027-01-05"
    completed: false
    completedAt: null
    createdAt: "2026-12-30T10:15:00.000Z"
    updatedAt: "2026-12-30T10:15:00.000Z"
```

## Lifecycle

- **Created**: on add. New items go to the top of the stored list; the page then sorts them for display.
- **Changed**: on edit (text, type, due date; completion and creation time are kept), and on done or not-done (which sets or clears `completedAt`).
- **Deleted**: on delete. The item is removed from the list. Nothing else is kept.
- **Exported**: no export action for this list was found in this app. Whether the account export includes it is not traced (open question).
- **Old or damaged records**: read through `normalizePromises`, which drops any entry without an id or text and repairs the other fields as listed above.

## Links to other apps' data

- **Tasks** (`tasks.json`): "Make a task" writes a new task to the Tasks app's store. Promise Land does not store tasks itself.
- **My Path** (`path.paths.json`): read only, to offer the active goal and open checkpoints. See [Path map](../path-map/README.md).
- **Dashboard summaries**: read this list through `lib/dashboard-data.ts`. They write nothing.
