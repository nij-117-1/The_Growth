# Promises I made: data

## Stored records

**1. Promises list**
- Name: promises.
- Storage: user-data namespace `people.promises` (file `people.promises.json` in the user's folder under the app data folder).
- Owner key: the signed-in username from `validateIdentity()`.
- Write frequency: each add, check, and delete.
- Limit: 50 promises; the list keeps the newest (new promises go first, the oldest are dropped when over 50).

Fields of one promise:

- **id** (text, 1 to 64 characters): generated on the server (random UUID).
- **text** (text, up to 200 characters, trimmed, required when added): the promise in the person's own words.
- **createdDay** (text, `YYYY-MM-DD`): the day it was added, set on the server.
- **checkedDay** (text, `YYYY-MM-DD`): the day it was last checked. Set to the add day, and reset to the day of each check (Kept, Still working on it, Could not keep it, Reopen).
- **status** (one of `open`, `kept`, `missed`): open is still being worked on; kept is done; missed is not kept. "Time to check" is not a stored status: it is worked out when the page is drawn (status open and checkedDay seven or more days ago).

Who sets each field: the person (text, and the choice of status); the server (id, createdDay, checkedDay).

## Example

Example (made-up values):

```text
promise
  id:         "1b9d3c7e-4f20-4a6b-9d1e-8c2f7a5b6e44"
  text:       "Send Sam the notes by Friday"
  createdDay: "2026-12-22"
  checkedDay: "2026-12-22"
  status:     "open"
```

Shown on the page, a week later, as "Time to check" with "Did you keep it?".

## Lifecycle

- **Created**: on Add, with status open and both days set to today.
- **Changed**: status and checkedDay change on each check. The text does not change after it is saved (there is no edit control in the code read).
- **Deleted**: on Delete (two taps). The Activity log entry for the promise is removed at the same time.
- **Exported**: no export on this page.
- **Old records**: kept up to 50 items; the oldest drop off when the limit is passed.

## Links to other apps' data

- Kept promises write "Kept a promise" to the [Activity log](../activity-log/data.md) (key `tools:promise:<id>`, source Tools, area People, proof self). Reopening, marking not kept, or deleting removes that entry.
