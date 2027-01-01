# Trip checklist: data

## Stored records

One file: **trip-checklist**, stored as `trip-checklist.json` in the person's folder in the app data folder (`DATA_DIR/user-data/<username>/`). The namespace is set in `webui/src/features/practical/trip/actions.ts` (`NAMESPACE = "trip-checklist"`).

- **Owner key**: the username from the session.
- **Write frequency**: on each tick, untick, add, delete, and start a new trip.
- **Activity log**: a separate entry is written only when a trip is complete (see Lifecycle).

### Saved state

- `id` (text, required): the trip's id. It starts as `first` and changes on "Start a new trip". Set by the app.
- `ticked` (list of item ids, required): ids of ticked items, fixed or own. Set by the person. Ids that do not match any item are ignored when they are ticked, but are not removed from the list by the read.
- `own` (list, at most 30): the person's own items.
  - `id` (text, required): unique id made on the server when the item is added. Set by the app.
  - `label` (text, 1 to 120 characters, required): the item's words. Set by the person.

Fixed items are not stored. Their ids and labels are in `list.ts`.

## Example (made-up values)

```
Example: trip-checklist.json
id: "b7f3c2d1-0000-4000-8000-000000000001"   (made-up)
ticked:
  - "id-valid"
  - "insurance"
  - "plug-adapter-1"
own:
  - id: "plug-adapter-1"
    label: "plug adapter"          (example label)
```

## Lifecycle

- **Created**: when the page is first used, the state starts empty (`id` "first", no ticks, no own items).
- **Changed**: on each tick, add, remove, or new trip.
- **Deleted**: an own item is removed with its tick. "Start a new trip" clears all ticks and keeps own items. Nothing is deleted from the file as a whole.
- **Activity log**:
  - When every fixed item and every own item is ticked, one entry is written with the key `tools:trip:<id>`, label "Trip checklist completed", area "life", source "tools", proof "self". The key includes the trip id, so each trip counts once.
  - When a tick is removed and the trip is no longer complete, that entry is removed.
  - "Start a new trip" does not remove the entry for the trip that was finished.
- **Exported**: no export action was found in this app. Whether the account export includes this file is not traced.
- **Old or damaged records**: the read does not normalise the file. A damaged file would be shown as it is. Open question.

## Links to other apps' data

- **Activity log** (`features/activity-log/lib/store.ts`): receives the completion entries. See [Activity log](../activity-log/README.md).
- **Budget**: the "Budget written" item is a reminder only; the trip data does not read the budget. See [Budget](../budget/README.md).
