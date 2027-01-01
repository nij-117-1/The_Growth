# Confidence Builder: data

## Stored records

### Task sets

- Name: `confidence-builder.sets`
- Storage: per-user JSON under the app data folder (`DATA_DIR`), with the shared user-data store (`readUserData` and `updateUserData`). Source: `features/practice/confidence-builder/lib/store.ts`.
- Owner key: the identity from `getCurrentIdentity()` on the server.
- Write frequency: when a set is created, regenerated, or deleted.
- Fields of each set:
  - `id` (text): unique id, made by the server. Required.
  - `form` (object): the choices the set was made from. Its fields are `focus` (text: a preset area, the custom text, or the word "random" before it is resolved), `situation` (text, optional), `comfort` (one of `low`, `medium`, `high`), and `instructions` (text, optional). Used again when more tasks are made.
  - `result` (object): `tasks` (a list of three to five tasks) and `coachNote` (text).
  - Each task has `title` (text: a short action name), `why` (text: one sentence on how it builds confidence), `steps` (a list of two to four short steps), and `successSign` (text: one observable sign the task went well).
  - `createdAt` (date-time text): when the set was made. Required.
  - `updatedAt` (date-time text): when the set last changed (including regeneration). Required.
- Limits: the focus area text, situation text and instructions are limited in length (`lib/validate.ts`). Sets that do not match the rules are dropped when read (`toConfidenceSet`).

### Practice log (history and round in progress)

- Name: `confidence-builder.log`
- Storage and owner: as for the sets.
- Write frequency: when a round starts, is rated, is marked done, is saved, is planned, is edited, or is deleted.
- Fields:
  - `entries` (list): finished rounds. Each entry has `id` (text, unique), `title` (text: the task title), `focus` (text: the area), `before` (a whole number from 1 to 5), `after` (a whole number from 1 to 5), `reflection` (text, optional, up to a length limit), and `completedAt` (date-time text).
  - `active` (object or empty): the round in progress. It has `task` (the task as above), `focus` (text), `before` (a number from 1 to 5, or empty until rated), `plannedFor` (a calendar day, or empty), `startedAt` (date-time text), `doneAt` (date-time text, or empty), `after` (a number from 1 to 5, or empty), and `reflection` (text).
- Only one round can be open at a time. Starting a round while one is open does nothing.

### Draft of the create form (this browser only)

- Name: `practice.confidence-builder.draft.v1`
- Storage: the browser's local storage, not the server.
- Holds the form values of the create page. It is removed after tasks are created.

### Activity-log entry

- Written when a round is saved. Key: `practice:confidence:` followed by the entry id. Source "practice", area "people", proof "self", label "Real-life confidence task".
- Removed when the matching history entry is deleted.
- The label is fixed; the task title is not sent to the log because it is built from the person's situation.

## Example (made-up values, for illustration only)

Example task set:

- `id`: "set-example-1"
- `form`: focus "speak-up", situation "Team meeting on Thursday", comfort "low", instructions ""
- `result.tasks[0]`: title "Ask one question in your next team meeting", why "Asking one question shows you are part of the conversation.", steps ["Write the question before the meeting.", "Ask it in the first half of the meeting."], successSign "You asked the question out loud."
- `result.coachNote`: "Take one small step at a time. If one feels hard, try a smaller version."
- `createdAt`: "2027-01-01T10:00:00.000Z", `updatedAt`: the same value

Example history entry:

- `id`: "entry-example-1"
- `title`: "Ask one question in your next team meeting"
- `focus`: "speak-up"
- `before`: 2, `after`: 3
- `reflection`: "Asked it, and it was easier than I thought."
- `completedAt`: "2027-01-03T15:30:00.000Z"

## Lifecycle

- Created: a set when the tasks come back; a round when the person presses "Start this task"; an entry when the round is saved.
- Changed: a set's tasks when regenerated (its form stays the same); a round's before and after ratings, plan, and reflection; an entry's reflection when edited.
- Deleted: a set when the person confirms delete; an entry when it is removed from the history (its activity-log entry is removed too); a round when it is dropped.
- Exported: not in the files read.
- Old records: sets and entries that do not match the rules are dropped when read.

## Links to other apps' data

- Reads the person's recent finished task titles for regeneration (from this app's log only).
- Writes to the shared activity log only.
