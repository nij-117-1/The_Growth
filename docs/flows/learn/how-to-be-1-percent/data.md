# How to Be 1%: data

## Stored records

### 1. Paths

- Name: one JSON file per path, `one-percent/<id>.json` under the app data folder (`dataPath("one-percent")`). Source: `webui/src/features/learning/one-percent/lib/store.ts`.
- Owner key: the username from `validateIdentity()`. The file is readable only by its owner; any other owner gets "not found".
- Scope key: `masterSubjectId`. Paths are listed for the active subject only.
- Write frequency: each start, each message, each answers edit, each plan build, each revision accept, each version save or restore, each check-in, each delete.
- Writes use a per-file lock.

Fields of a path (`OnePercentSessionSchema`):

- `id`: text, required.
- `owner`: text, required. Set by the server. Never sent to the browser.
- `masterSubjectId`: text or empty. The subject the path belongs to.
- `title`: text, required. Set from the field the person named.
- `form`: the start form:
  - `field`: text, 2 to 200 characters. "Tell the coach the field you want to master" when shorter than 2.
  - `current_level`: one of "Beginner", "Intermediate", "Advanced", "Not sure".
  - `goal`: text, up to 500 characters, optional.
  - `hours_per_week`: one of "2 to 3", "5", "10 or more" (shown as "… hours").
  - `constraints`: text, up to 500 characters, optional.
- `messages`: the coach chat, oldest first. Each message has `id` (text), `role` (`user`, `assistant` or `note`), `content` (text, 1 to 8000 characters) and `createdAt` (time stamp). A `note` records a change the person made to their answers.
- `coachSuggestsPlan`: true or false. Set when the coach says the plan can be built.
- `versions`: the plan versions, newest first. Up to 20 are kept. Each version has:
  - `id`: text.
  - `createdAt`: time stamp.
  - `source`: one of `generated`, `edited`, `revised`, `restored`.
  - `sections`: one text per plan section id (seven sections), each 1 to 4000 characters after trimming.
- `practiceDays`: a list of "YYYY-MM-DD" days in the person's own time zone. Newest 400 kept. Defaults to none for older paths.
- `createdAt`, `updatedAt`: time stamps. Set by the server.

The seven plan section ids, in order: `top_practice`, `key_skills`, `check_yourself`, `four_week_plan`, `daily_action`, `traps`, `progress_evidence`.

Example record (made-up values, labelled Example):

```
Example path
  id: "op-example-1"
  owner: (the signed-in username)
  masterSubjectId: "subject-example-1"
  title: "Thai boxing"
  form:
    field: "Thai boxing"
    current_level: "Beginner"
    goal: "Compete in an amateur fight within a year."
    hours_per_week: "5"
    constraints: "A knee injury."
  messages: [ { role: "user", content: "..." }, { role: "assistant", content: "..." } ]
  coachSuggestsPlan: true
  versions: [ { source: "generated", sections: { top_practice: "...", ... } } ]
  practiceDays: ["2026-05-01", "2026-05-02"]
  createdAt: "2026-05-01T08:00:00.000Z"
  updatedAt: "2026-05-02T19:00:00.000Z"
```

### 2. Delete

- Deleting a path removes its file, so the chat, the plan history and the practice days go with it. No undo.

## Lifecycle

- Created from the start form; the first coach reply is added at once.
- Changed by messages, plan builds, revisions, edits, restores and check-ins.
- Deleted after a confirmation.
- Old records: a path with no `practiceDays` reads as none; an unknown plan source is refused by the schema.

## Links to other data

- "Map this" creates a Maps & Skills map with `source` set to the path's module and id. The path itself is not changed.
- Maps & Skills reads paths as import options; nothing is copied until the person imports.
