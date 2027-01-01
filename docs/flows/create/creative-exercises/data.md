# Creative Exercises: data

## Stored records this page reads or writes

### 1. "Try it this week" list

- **Name in code:** user-data namespace `gym.tries`.
- **Storage:** the per-person JSON store (`USER_DATA_DIR`, or `DATA_DIR/user-data`), one file per person and namespace. Read and written by `webui/src/features/gym/create/lib/store.ts`.
- **Owner key:** the signed-in username, from the sign-in check. Never sent by the browser.
- **Scope:** one list for the whole person, not per master subject. The page says so.
- **Write frequency:** on each add, each result report, and each delete. Nothing is written on page view.

**Fields of each item**

- `id`: text. A random id made on the server when the item is added. Used to find the item for a report or a delete. Required.
- `at`: text, an ISO date-time string, set when the item is added. Required. Shown nowhere on this page.
- `idea`: text. What the person wants to try, trimmed, 1 to 300 characters. Required. Shown as the item's title in the list.
- `happened`: text. What happened when the person tried it, trimmed, up to 1000 characters. Empty until the person reports. An item with any non-blank text here moves to "Done".

**Limits applied in code**

- Up to 50 items (`MAX_TRIES`). When a new item is added, the list keeps the newest 50. When the stored list is read, only the first 50 stored items are used.
- Items that do not have a text `id`, `at`, `idea`, and `happened` are dropped on read.

**Example**

Example (made-up values):

```
{
  "id": "0b7e4c1a-2d9f-4e3b-9a61-5c8f2e7d1b04",
  "at": "2027-01-02T09:15:00.000Z",
  "idea": "Cook the soup idea for one person",
  "happened": ""
}
```

**Who sets each field**

- `id`, `at`: the app, on add.
- `idea`: the person, typed or from an example button.
- `happened`: the person, on report.

### 2. Activity-log entries for tries (written here, read by the activity log)

- **Name in code:** activity-log store, key `gym:try:<id>`, written by `reportTryAction` and removed by `deleteTryAction`.
- **Fields written:** a day, a time, the source "gym", area "craft", the label "Tried an idea", and proof "self". These are set in code, not by the person.
- **Read by:** the activity log. See [activity-log](../../personal/activity-log/README.md).

## Lifecycle

- **Created:** when the person adds an idea (item) and when the person first reports on it (activity entry).
- **Changed:** when the person reports a result. The result text can be sent again, and each save overwrites the text. The code has no way to clear a result in the page.
- **Deleted:** when the person taps "Delete" twice. The item is removed from `gym.tries`, and its activity entry is removed. Nothing is kept for undo.
- **Exported:** no export is offered on this page. Whether the person's data can be exported elsewhere was not checked here.
- **Old records:** no expiry. The 50-item cap drops the oldest items when a new one is added.

## Links to other apps' data

- The activity-log entries above are read by [activity-log](../../personal/activity-log/README.md).
- The Idea Gym and Idea Mixer screens write their own records to the shared attempts store `gym.attempts`. This page does not read that store. See [idea-gym](../idea-gym/README.md) and [idea-mixer](../idea-mixer/README.md).
