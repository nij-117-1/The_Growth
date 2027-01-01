# Data: shared gym exercise engine

This file lists every stored record that the exercise engine and its four pages read or write. Server records are stored as one JSON file per person and per namespace, under the user-data folder inside the app data folder (`USER_DATA_DIR`, which defaults to `user-data` under `DATA_DIR`). The file name is `<namespace>.json` inside the person's folder. The owner key is always the person's username, taken from the signed-in session on the server (`validateIdentity()`). The browser never sends the owner.

Terms:
- **Namespace**: the name of one record group, such as `gym.attempts`.
- **Activity log**: the app's shared list of completed activities. Each entry has a key, and the same key is counted once (from the comment on `ActivityEntry` in `webui/src/features/activity-log/types.ts`).

## 1. Saved attempts (`gym.attempts`)

- **Written by**: Save only, Get AI feedback, and Delete on the exercise screen; Delete and Delete everything on My work. Code: `webui/src/features/gym/actions.ts` and `webui/src/features/gym/journey/actions.ts`.
- **Read by**: Today (the pick and the day counts), My work, and the exercise screen's past-attempts list (up to 20 per exercise). Code: `webui/src/features/gym/lib/store.ts`.
- **Storage**: `gym.attempts`, one list per person.
- **Owner key**: the username from the signed-in session.
- **Write frequency**: once per save, delete or AI feedback. Each write replaces the whole list.
- **Cleaning on read and write**: the list is cleaned by `webui/src/features/gym/lib/attempts.ts`. Items missing an `id`, an `exerciseId`, a known `app`, or a `createdAt` are dropped. Text is cut to the limits below. The list is sorted newest first and kept to 500 items.

Fields:

- **id**: text, up to 64 characters when sent by the browser. Made by the server as a random unique id on the first save. A re-save sends the same id back so the same record is updated. Meaning: the attempt's identifier.
- **exerciseId**: text, up to 80 characters. The exercise the attempt is for, for example `think-argument`. Set by the browser. Must match a known exercise, or the save fails with "Unknown exercise."
- **app**: one of `create`, `studio`, `think`, `feel`. Set by the server from the exercise. Meaning: which Mind Gym area the exercise belongs to.
- **field**: text, up to 80 characters. Meaning: the "Your field" value (for example "guitar"). Set by the person. Empty for exercises that do not use a field.
- **prompt**: text, up to 2000 characters. Meaning: the task the person was given. Set by the app (a starter task, or a task from "New AI task") and sent back by the browser.
- **response**: text, up to 8000 characters. Meaning: the person's attempt. Set by the person. When only a photo was sent, the value is the text `(photo)`. The photo itself is not stored.
- **feedback**: either nothing (`null`) or an object with four text parts, each up to 4000 characters. Set by the model (for Get AI feedback only). Meaning: the four parts of AI feedback:
  - **strength**: what worked.
  - **improve**: the most useful thing to improve.
  - **nextStep**: a small action to try on a retry.
  - **example**: a short example or answer, when useful; otherwise empty.
  A save with the same text as before keeps the earlier feedback. A save with new text and no AI call clears the feedback.
- **createdAt**: date and time in ISO format (UTC). Set by the server on the first save. Meaning: when the attempt was first saved.
- **updatedAt**: date and time in ISO format (UTC). Set by the server on every save. Meaning: when the attempt was last saved.

Example (made-up values, for the shape only):

```
Example
{
  "id": "3f1c9a2e-0000-4000-8000-000000000001",
  "exerciseId": "think-argument",
  "app": "think",
  "field": "",
  "prompt": "“Everyone at my office switched to standing desks and they seem happier. So standing desks make people happy.”\n\nWhat is weak here, and what would make it stronger?",
  "response": "The weak part is that 'seem happier' is a guess. It would be stronger if we asked the staff.",
  "feedback": {
    "strength": "You found the unsupported claim.",
    "improve": "Say why the evidence is weak in one sentence.",
    "nextStep": "Name one question you would ask the staff.",
    "example": ""
  },
  "createdAt": "2027-01-01T09:30:00.000Z",
  "updatedAt": "2027-01-01T09:35:00.000Z"
}
```

### Lifecycle

- **Created**: on the first Save only or Get AI feedback. The server makes the id and both times.
- **Changed**: on any later save. The same id is reused. `createdAt` is kept, `updatedAt` is set.
- **Deleted**: by the two-tap Delete on an attempt, or by Delete everything on My work (which requires typing `DELETE`). Each delete also removes the matching activity entry (section 2).
- **Exported**: My work can download the list as a Markdown file. The file is built in the browser from the list on screen (`webui/src/features/gym/journey/lib/export.ts`). The dialog text says the download does not include check-ins or trainer progress.
- **Old records**: the list keeps the newest 500 and drops the rest on the next write. No time-based removal was found in the code read for this document. An attempt for an exercise that no longer exists still shows in My work, under the title "Older exercise".

## 2. Activity log entries for attempts

- **Written by**: each save (Save only or Get AI feedback), and removed by each delete. Code: `webui/src/features/gym/actions.ts`, functions `persist` and `deleteAttemptAction`.
- **Storage**: the app's activity log (`webui/src/features/activity-log/lib/store.ts`). It is not stored under `gym.*`.
- **Owner key**: the username from the signed-in session.
- **Write frequency**: once per save. The key is the attempt's own key, so an edit does not count again.

Fields (names as written to the log):

- **key**: text. Set to `gym:attempt:<attempt id>`. Meaning: the stable key that makes the entry count once.
- **day**: date in `YYYY-MM-DD`. Set from the first save. Meaning: the day the activity counts for.
- **at**: date and time in ISO format, from the first save.
- **source**: always `gym`.
- **area**: `craft` for create and studio exercises, `mind` for think and feel exercises.
- **proof**: always `self`. Meaning: the person reported it; nothing checked it.
- **label**: the exercise's title (for example "Argument Checker"). Set by the app. Not the person's text.

## 3. Session results (`gym.results`), read only here

- **Written by**: other Mind Gym features that finish a session (drills, maths, memory, focus, Idea Gym). The exercise engine does not write to it. Code that reads it: `webui/src/features/gym/progress/lib/store.ts`.
- **Read by**: My progress only.
- **Owner key**: the username from the signed-in session.
- **Cleaning**: kept sorted by date, at most 3000 items, one item per key. Dates that are not valid are dropped.
- **Delete**: Delete progress history on My progress clears the whole list.

Fields:

- **key**: text. Meaning: a stable key; a new result with the same key replaces the old one.
- **at**: date and time in ISO format.
- **area**: one of `think`, `maths`, `memory`, `ideas`, `focus`.
- **activity**: text, up to 60 characters. Meaning: the name of the activity, for example "Idea Gym".
- **correct**: whole number, 0 to 10000. For ideas: ideas listed. For focus: minutes.
- **total**: whole number, 0 to 10000. For ideas: kinds of ideas (0 if not said). For focus: distractions.

## 4. Practice log (`gym.practice`), read only here

- **Written by**: other features, outside the engine. Not traced in detail for this document.
- **Read by**: Today (for the week strip and the "practised today" check) and My work (for day counts).
- **Owner key**: the username from the signed-in session.
- **Fields read here**: `kind` (the value `studio` or `memory` is checked), `activity` (text, read for the Think and Studio drill names), and `at` (date and time in ISO format, converted to a day).

## 5. Goals profile (`gym.profile`)

- **Written by**: Save on the goals form on Today. Code: `webui/src/features/gym/journey/actions.ts` (`saveGymProfileAction`) and `webui/src/features/gym/journey/lib/store.ts`.
- **Read by**: Today (to pick exercises and show "Picked for").
- **Owner key**: the username from the signed-in session.
- **Write frequency**: each time Save is pressed on the goals form.
- **Not cleared** by Delete everything on My work, as far as the code read shows.

Fields:

- **goals**: a list. Each value is one of `create`, `studio`, `think`, `feel`, `memory`, `focus`, `maths`. Meaning: what the person wants to grow. Set by the person. Optional; an empty list is allowed.
- **field**: text, up to 80 characters, trimmed. Meaning: the person's field (for example "pottery"). Set by the person. Empty is allowed.
- **minutes**: one of `5`, `10`, `20`, or nothing (`null`). Meaning: how long the person has today. Set by the person.

Example (made-up values, for the shape only):

```
Example
{
  "goals": ["think", "studio"],
  "field": "pottery",
  "minutes": 10
}
```

If the stored value cannot be read, the page shows "Your goals could not be loaded. Reload to try again." and does not guess.

## 6. Browser drafts (local storage, not on the server)

These are kept in the browser's local storage by the exercise screen (`webui/src/features/gym/components/useStoredText.ts`). They are not sent to the server until the person saves. Nothing on the server deletes them. Clearing the browser's site data removes them.

- **gym.field**: text. The "Your field" value, shared by all exercises. Sent only with exercises that use a field.
- **gym.prompt.<exercise id>**: text. The task currently shown for that exercise.
- **gym.draft.<exercise id>**: text. The typed attempt for that exercise. Kept when the task changes, with a note.
- **gym.stuck.<exercise id>**: text. The "What feels stuck?" text for the exercises that ask it.

Example key names only: `gym.draft.think-argument`. No real values are shown here.

## Links to other areas' data

- **Activity log**: section 2 writes to it and removes from it.
- **Think trainer record** (`gym.think`): cleared by Delete everything on My work. Its own document is outside this folder.
- **Feel records**: the emotion check-ins, moments, notes and bounces are removed by Delete everything on My work. Their own documents are in [Feel](../../personal/feel/README.md).
- **The Edge** (`/gym/edge`) uses its own records, documented in [The Edge](../../organise/the-edge/README.md).

## Open questions

- The code that removes the activity keys `gym:create:<id>` was not traced, so the writer of those keys is unknown.
- The store functions called by Delete everything for emotion check-ins and Feel records were not opened in this pass; the list of what they remove comes from the action's code and the dialog text.
- The writers of the practice log (`gym.practice`) were not traced.
