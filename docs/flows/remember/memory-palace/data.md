# Memory Palace: data

## Stored records

### 1. Palaces (the palace list)

- **Name**: memory palaces.
- **Storage**: per-user file `gym.palaces.json`, in the user's folder under the user data folder (`USER_DATA_DIR`, default `DATA_DIR/user-data`).
- **Owner key**: the signed-in user's name (folder name), set on the server.
- **Subject key**: none. Palaces are not tagged with a master subject.
- **Write frequency**: on save, on each walk result, and on delete.
- **Limit**: 20 palaces per user; 3 to 20 places per palace.

Fields of one palace:

- `id`: text, up to 64 characters. Made on the server when the palace is created. App.
- `name`: text, 1 to 60 characters after trimming. Person types it. Required.
- `places`: list of text. Each item 1 to 60 characters after trimming. 3 to 20 items. Person types one per line.
- `last`: optional. `correct` (whole number) and `total` (whole number). App, from the last walk. Kept when the route is unchanged (see lifecycle).

Example (made-up values, labelled Example):

```json
{
  "id": "example-palace-1",
  "name": "Example route",
  "places": ["Front door", "Hall table", "Sofa"],
  "last": { "correct": 2, "total": 3 }
}
```

### 2. Walk rounds (shared practice log)

- Each walk also writes a round to the practice log, with `activity` set to `palace`, `kind` set to `memory`, and the correct and total counts. This is the same log as Memory Drills (see [Memory Drills data](../memory-drills/data.md)).

## Lifecycle

- **Created**: on Save palace, with a new id and no `last` result.
- **Changed**:
  - on edit, the name and places change;
  - when the places change, the last walk is dropped;
  - when the name changes but the places do not, the last walk is kept (from `savePalaceAction`: kept only when the route is the same);
  - on walk result, `last` is replaced.
- **Deleted**: on Delete. The palace is removed from the list. Its walk rounds stay in the practice log.
- **Exported**: none.
- **Old records**: entries with a malformed or missing `last` are read as having no last walk. Entries missing an id, name, or a list of places are dropped when read.
- **Limit reached**: a new palace is refused with "You can keep up to 20 palaces. Delete one first."

## Links to other apps' data

- Walk rounds feed the Memory Drills levels and the progress list. See [Memory Drills](../memory-drills/data.md).
