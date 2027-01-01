# Boxing Coach: data

## Stored records

### 1. Coach record (progress and today's plan)

- **Name**: Boxing Coach state, one record per master subject.
- **Storage**: a per-user file `martial-arts.json` in the user's folder under the user data folder (`USER_DATA_DIR`, default `DATA_DIR/user-data`). The file holds a list of records; each record is tagged with `masterSubjectId`. Records for other subjects are kept unchanged.
- **Owner key**: the signed-in user's name (folder name), set on the server.
- **Subject key**: `masterSubjectId`, the active subject when the record is written.
- **Write frequency**: on each plan made or removed, each completion, and each pass change.

Fields of one record:

- `masterSubjectId`: text. App.
- `progress`: a map from technique id to its progress (see 2).
- `plan`: today's session plan, or none (see 3).

### 2. Technique progress

- One entry per technique id that has been drilled or passed.
- Fields:
  - `passedAt`: time, optional. Set when you pass the technique by self-check. Cleared on undo.
  - `lastDrilledOn`: a date text "YYYY-MM-DD", optional. The last day it was drilled in a finished session.
  - `timesDrilled`: whole number, 0 or more.
- Technique ids are fixed and must not be renamed (the progress refers to them).

Example (made-up values, labelled Example):

```json
{
  "masterSubjectId": "example-subject",
  "progress": {
    "jab": { "lastDrilledOn": "2027-01-01", "timesDrilled": 2, "passedAt": "2027-01-01T18:30:00.000Z" }
  },
  "plan": null
}
```

### 3. Session plan

- **Fields**:
  - `id`: text. Made on the server.
  - `date`: "YYYY-MM-DD".
  - `pain`: none, mild, or sharp. Sharp plans are never kept.
  - `painWhere`: text, up to 100 characters. Person types it when the pain is mild.
  - `minutes`: one of 10, 20, 30, or 45. Person picks it.
  - `intro`: text. Model or basic plan.
  - `warmup`: list of text. Model or basic plan.
  - `blocks`: list. Each with `techniqueId`, `title`, `rounds` (1 to 5), `workSec` (60 to 180), `restSec` (30 to 90), `instructions` (list), and `selfCheck` (text). Model or basic plan.
  - `cooldown`: list of text.
  - `source`: "ai" or "basic".
  - `createdAt`: time.
  - `completedAt`: time, optional. Set on completion.
- Written on each plan made; removed on sharp pain or a red flag (if unfinished); marked complete on completion.

Example (made-up values, labelled Example):

```json
{
  "id": "example-plan-1",
  "date": "2027-01-01",
  "pain": "none",
  "painWhere": "",
  "minutes": 20,
  "intro": "Short, light session on stance and footwork.",
  "warmup": ["Skip rope for one minute"],
  "blocks": [
    { "techniqueId": "jab", "title": "Jab", "rounds": 3, "workSec": 120, "restSec": 30, "instructions": ["Jab in the air, slowly."], "selfCheck": "Stand in front of a mirror and check your hand returns to guard." }
  ],
  "cooldown": ["Shake out the arms"],
  "source": "basic",
  "createdAt": "2027-01-01T09:00:00.000Z"
}
```

### 4. Completion input (not stored as such)

- `effort` (1 to 10), `feel` (1 to 5), and `note` (up to 500 characters). Their values are written to the Practice Log session (when one is written) and the pain note and completion note are joined into its notes.

### 5. Activity log entry (written on completion)

- One entry with the label "Boxing session", area body, proof self, for the plan's date. Key `boxing:<plan id>`.

### 6. Practice Log session (written on completion, conditionally)

- Written only when the active subject's name contains "box" or the subject already has progress. Fields are described in [Practice Log data](../../organise/practice-log/data.md#sessions-written-by-boxing-coach).

### 7. Curriculum (fixed, not stored)

- Four stages: Base; Straight punches; Hooks and uppercuts; Defence and flow.
- Techniques in teaching order, each with `id`, `name`, `kind` (stance, footwork, punch, defence, or combination), `stage`, `cues`, `mistakes`, `drill`, `passTest`, and `requires`.
- Source: `webui/src/features/practice/martial-arts/lib/curriculum.ts`.

## Lifecycle

- **Created**: a coach record on the first plan or pass for a subject. A plan on each make.
- **Changed**: progress on completion and pass changes; the plan on make, removal, or completion.
- **Deleted**: the plan is removed on sharp pain or a red flag (when unfinished), or when replaced. Progress is kept. Undoing a pass removes `passedAt` only; the drill count and last-drilled date stay (`lib/progress.ts`, `setPassed`).
- **Exported**: none.
- **Old records**: an invalid stored plan is read as no plan.

## Links to other apps' data

- [Practice Log](../../organise/practice-log/data.md): read for the recent sessions in planning; written on completion when the subject qualifies.
- [Activity log](../../personal/activity-log/README.md): receives a "Boxing session" entry on completion.
