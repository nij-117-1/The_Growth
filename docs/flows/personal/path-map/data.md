# Path map: data

## Stored records

One file holds the paths: **path.paths**, stored as `path.paths.json` in the person's folder in the app data folder (`DATA_DIR/user-data/<username>/`). The namespace is `PATH_NAMESPACES.paths` in `webui/src/features/path/lib/store.ts`. Other My Path screens read the same file.

- **Owner key**: the username from the session.
- **Write frequency**: on create, on each tick, on each stage or details save, on switch, on confirm, and on delete. AI drafts write once, when the draft is made.

The whole document:

- `activeId` (text or null): the id of the path shown on `/path/map`. Falls back to the first path when it is missing.
- `paths`: list of paths (at most 10, from `LIMITS.paths`).

### Path

- `id` (text, required): unique id (random, made on the server). Set by the app.
- `goal` (text, required): what the person is aiming for. Trimmed, at most 200 characters. Set by the person.
- `field` (text, required): the field of work or study. At most 80 characters. Set by the person.
- `pack` (one of `medicine`, `sport`, `general`, required): the type of field. It chooses the safety note and examples. Set by the person.
- `country` (text, optional, default empty): at most 60 characters. Set by the person.
- `hoursPerWeek` (number from 0 to 100, or null): hours a week the person can give. Set by the person.
- `stages` (list, at most 12): see Stage.
- `stageId` (text): the stage the person is working on now. Set by the person or by the app when it picks the first open stage.
- `aiDrafted` (true or false): true while the stages are an AI draft the person has not confirmed. Set by the app; cleared by "This looks right".
- `sources` (list, at most 12): links cited by the AI draft. Each has `title` (text, at most 200) and `url` (text starting with http:// or https://, at most 500). Set by the app from search results only.
- `createdAt` and `updatedAt` (text, ISO date-time, required): set by the app.

### Stage

- `id` (text, required): unique id. Set by the app.
- `title` (text, required): at most 120 characters. Set by the person or the AI draft.
- `summary` (text): at most 1000 characters. Set by the person or the AI draft.
- `checkpoints` (list, at most 12): see Checkpoint.

### Checkpoint

- `id` (text, required): unique id. Set by the app.
- `text` (text, required): at most 300 characters. Set by the person or the AI draft.
- `done` (true or false, required): ticked or not. Set by the person.

Coach Circle adds its own records to a separate file; see [Coach circle](../coach-circle/README.md).

## Example (made-up values)

```
Example: path.paths.json
activeId: "p-3001"           (made-up)
paths:
  - id: "p-3001"
    goal: "Run 800 m at national level"   (example goal)
    field: "Athletics"
    pack: "sport"
    country: "Example country"
    hoursPerWeek: 6
    stageId: "s-4002"
    aiDrafted: false
    sources: []
    stages:
      - id: "s-4001"
        title: "Build a base"
        summary: "Run regularly and build strength."
        checkpoints:
          - id: "c-5001"
            text: "Run three times a week for four weeks."
            done: true
      - id: "s-4002"
        title: "Train for the distance"
        summary: ""
        checkpoints:
          - id: "c-5002"
            text: "Time a 400 m run each week."
            done: false
    createdAt: "2026-12-01T08:00:00.000Z"
    updatedAt: "2026-12-30T08:00:00.000Z"
```

## Lifecycle

- **Created**: by the setup form (AI or template). The new path becomes the active path.
- **Changed**: on ticks, stage edits, details edits, redraft, confirm, and switching the active path. Each change rewrites that path's record and updates `updatedAt`.
- **Deleted**: "Delete this path" removes the path and its related data first (see below), then removes the path record.
- **Exported**: no export action for this file was found in this app. The Scores and coach data have their own files.
- **Old or damaged records**: read through `normalizePathDoc`. Any path that does not parse is dropped from the list. The `activeId` is moved to the first path that remains.

### Related data removed with a path (`webui/src/features/path/lib/cleanup.ts`)

- **Coach Circle** (`path.coach`): invitations for that path are removed first.
- **Scores** (`path.scores`): measures and results for that path are removed.
- **Today** (`path.today`): completed-today marks for that path are removed.
- **Saved situations** (`path.situations`): saved items for that path are removed.
- **Known skills** (`path.known`): entries and profiles for that path are removed.

## Links to other apps' data

- **Promise Land** reads the active path (`loadPathOffer`) to offer its goal and open checkpoints. It writes nothing here.
- **Coach Circle** reads and changes the invitations for a path, and reads the path's stages to show a coach. See [Coach circle](../coach-circle/README.md).
- **Money**: the Money app's "Look after my money" path is stored in this same file.
