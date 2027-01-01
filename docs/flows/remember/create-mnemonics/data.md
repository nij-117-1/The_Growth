# Create mnemonics: data

## Stored records

### 1. Form draft (browser only)

- **Name**: the form draft.
- **Storage**: the browser's local storage, under a key that includes the active master subject.
- **Owner key**: the browser session; not on the server.
- **Write frequency**: each change to the form.
- **Fields**: `topic` (the facts text, 5 to 2000 characters, required) and `technique` (one of the seven technique names, default "Best Fit").

### 2. Saved set id (browser only)

- **Name**: the id of the set saved from this run.
- **Storage**: the browser's local storage, keyed by the active subject.
- **Write frequency**: on save, and cleared on reset.
- **Fields**: one text value (the set id).

### 3. Generated result (this run only, server returns it)

- **Name**: the memory response.
- **Storage**: not stored on the server during generation. Held in the browser for this run. If saved, it becomes part of the saved set (see 4).
- **Fields**:
  - `technique_used` (text, optional): the technique the model used.
  - `explanation` (text): a short explanation.
  - `memory_hooks` (list): each with `concept` (text) and `hook` (text).
  - `retention_plan` (list): each with `when` (text) and `task` (text).
  - `completed_steps` (list of whole numbers, optional): which steps are done.
- **Source**: `webui/src/features/learning/memory-helper/types/index.ts`.

Example of a result (made-up values, labelled Example):

```json
{
  "technique_used": "Acronyms",
  "explanation": "The first letters of the planets spell a short phrase.",
  "memory_hooks": [{ "concept": "Mercury", "hook": "Mighty" }],
  "retention_plan": [{ "when": "Day 1", "task": "Say the phrase from memory." }]
}
```

### 4. Saved memory set (server file)

- **Name**: saved memory sets.
- **Storage**: the shared file `memory-sets.json` in the data folder, with each record tagged by owner and subject.
- **Owner key**: `owner`, set from the signed-in user's name on the server.
- **Subject key**: `masterSubjectId`, set from the active subject at save time.
- **Write frequency**: once on save; then with each review, edit, progress change, or delete (see [Spaced Revision data](../spaced-revision/data.md)).
- **Fields set at creation** (from `saveMemorySetAction`):
  - `id`: text, a random id.
  - `title`: text, the topic on one line, cut to 60 characters with "…" if longer.
  - `topic`, `technique`, `technique_used`, `explanation`, `memory_hooks`, `retention_plan`: copied from the request and the result.
  - `box`: 1.
  - `dueAt`: one day after saving.
  - `timesReviewed`: 0. `timesRemembered`: 0. `lastReviewedAt`: none.
  - `completed_steps`: only if sent.
  - `createdAt`, `updatedAt`: the save time.
- Full field list: [Spaced Revision data](../spaced-revision/data.md).

Example of a saved set (made-up values, labelled Example):

```json
{
  "id": "example-set-2",
  "owner": "example-user",
  "masterSubjectId": "example-subject",
  "title": "The 8 planets",
  "topic": "The 8 planets in order: Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune",
  "technique": "Acronyms",
  "memory_hooks": [{ "concept": "Mercury", "hook": "Mighty" }],
  "box": 1,
  "dueAt": "2027-01-02T09:00:00.000Z",
  "timesReviewed": 0,
  "timesRemembered": 0,
  "lastReviewedAt": null
}
```

## Lifecycle

- **Created**: on Save for revision. The draft and result stay in the browser until you reset or clear.
- **Changed**: the draft changes as you type. The result changes only when you generate again or tick a step.
- **Deleted**: the draft is removed on Reset. The set is removed only from Spaced Revision.
- **Exported**: the plan can be downloaded as a calendar file (`.ics`). The copy and download actions in the result also build Markdown text in the browser.
- **Old records**: none for this app beyond the saved set's own history.

## Links to other apps' data

- The saved set is read by [Spaced Revision](../spaced-revision/data.md).
- The active master subject comes from the master subject settings (not documented here). Its name, kind, goal, level, hours per week, equipment, and constraints are sent to the model as hidden context when present (`master-subject/lib/prompt.ts`).
