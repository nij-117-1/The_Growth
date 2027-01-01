# Task of the Day: data

## 1. Per-subject state (server)

- **Name in code:** user-data namespace `daily-task` (`webui/src/features/practice/daily-task/lib/store.ts`).
- **Storage:** the per-person JSON store (`USER_DATA_DIR`, or `DATA_DIR/user-data`), one file per person. The file is a list with one record per master subject.
- **Owner key:** the signed-in username, and the subject's id inside each record.
- **Write frequency:** on each choices request, choice, repeat, done or skip, and pain refusal. Each write is a locked read-then-write of the list; other subjects' records are kept unchanged.

**Fields of one record (one subject)**

- `masterSubjectId`: text, the subject's id. Required.
- `form`: the last settings, or empty before the first choices request. Fields:
  - `level`: one of "beginner", "some", "intermediate", "advanced" (shown as "Complete beginner", "Some experience", "Intermediate", "Advanced"). Required.
  - `minutes`: one of 5, 10, 20, 30. Required.
  - `focus`: text, up to 100 characters. Optional (for example "kicks, rhythm").
  - `have`: text, up to 200 characters. Optional. Starts from the subject's equipment.
  - `custom`: text, up to 500 characters. Optional. The person's own instructions.
- `offer`: today's choices, or empty. Fields:
  - `date`: text, the day the choices were made, "YYYY-MM-DD". Only choices for today are used.
  - `pain`: "none", "mild", or "sharp", the pain answer when the choices were made.
  - `source`: "ai" (written by the model), "basic" (fixed choices after an AI failure), or "fixed" (dry-land choices for water and first-aid subjects).
  - `options`: one to three choices (see below).
- `history`: up to five tasks, newest first (see below).

**Fields of one choice (`TaskOption`)**

- `id`: text, up to 60 characters. For example "ai-review", "ai-next", "ai-light", "basic-review", "fixed-0". Required.
- `kind`: "review" (something hard or fading), "next" (one new step), or "light" (a five-minute task for a tired day). Required.
- `title`: text, up to 120 characters. Required.
- `why`: text, up to 300 characters. One sentence.
- `steps`: one to six texts, each up to 300 characters.
- `selfCheck`: text, up to 300 characters. How the person can tell it went well.
- `minutes`: 5, 10, 20, or 30. The light choice is always 5.

**Fields of one task in history (`DailyTask`)**

All fields of a choice, plus:

- `date`: text, "YYYY-MM-DD". The day the task was chosen. Required.
- `pain`: "none", "mild", or "sharp", the pain answer when the task was chosen. Required.
- `status`: "open" (not yet done), "done", or "skipped". Required.
- `feel`: "easy", "right", or "hard". Set when done. Optional.
- `note`: text, up to 300 characters. The person's note. Optional.

The pain place (the "Where does it hurt?" text) is **not stored**. It is used for the red-flag check and sent to the AI model in the request, and then dropped.

**Limits applied in code**

- Five tasks in `history` (`HISTORY_SIZE`). Choosing a new task drops the oldest beyond five.
- One open task per day: choosing a task for today removes any other open task for today.
- Bad entries are dropped on read: an entry without a valid id, kind, title, steps, minutes, status, date, or pain is not kept.

**Example**

Example (made-up values, shortened):

```
{
  "masterSubjectId": "subject-example-2",
  "form": { "level": "some", "minutes": 10, "focus": "rhythm", "have": "small room", "custom": "" },
  "offer": null,
  "history": [
    {
      "id": "ai-next",
      "kind": "next",
      "title": "Clap the beat, then clap between the beats",
      "why": "One clear focus is easier to improve than many.",
      "steps": ["Clap the beat for one minute.", "Clap between the beats for one minute."],
      "selfCheck": "Record yourself and compare the first and last try.",
      "minutes": 10,
      "date": "2027-01-02",
      "pain": "none",
      "status": "done",
      "feel": "right",
      "note": "Slow in the second minute."
    }
  ]
}
```

**Who sets each field:** the person sets `form` (level, minutes, focus, have, custom) and `feel` and `note`. The model writes the choice text (`title`, `why`, `steps`, `selfCheck`). The app sets `id`, `kind`, `minutes` (the light choice is fixed at 5), `date`, `pain` (the level only), `status`, and `source`.

## 2. Practice Log session (server)

- **Name in code:** Practice Log store, user-data namespace `practice-log` (`webui/src/features/practice/practice-log/lib/store.ts`). See [Practice Log](../../organise/practice-log/README.md).
- **Written when:** the person marks a task "Done" (with a feel). Never for "Skip today".
- **Id:** `daily-<task id>`. A second write for the same task does nothing, so a double tap cannot add two sessions.
- **Fields written:**
  - `id`: text, as above.
  - `date`: the task's day.
  - `subject`: the subject's name (shortened to the log's limit).
  - `minutes`: the task's minutes.
  - `focus`: the task's title (shortened to the log's limit).
  - `type`: "study" for a knowledge subject, otherwise "drill".
  - `effort`: 3 for "easy", 5 for "right", 8 for "hard". This is a number the log needs; the person did not type it.
  - `feel`: 3, a fixed value written by the app.
  - `notes`: text made by the app from the pain answer (when not "none", "Pain before practice: <level>."), "Task felt <feel>.", and the person's note, joined with spaces (shortened to the log's limit).
  - `createdAt`, `updatedAt`: the time of the save.
- **Limit:** the log holds a fixed maximum number of sessions per subject. When full, the save is refused with "Your practice log is full. Delete old entries first."

## 3. Activity-log entry (server)

- One entry per "Done", with key `daily-task:<task id>`, the task's day, the time, source "practice", proof "self", label "Task of the Day", and an area chosen from the subject kind: body for physical and mixed subjects, craft for creative subjects, knowledge for knowledge subjects. See [activity-log](../../personal/activity-log/README.md).

## Lifecycle

- **Created:** the settings on the first choices request; the choices each time they are made (replacing the previous choices); a task when one is chosen, repeated, or adjusted.
- **Changed:** "Done" or "Skip today" sets the status, the feel, and the note. The note can only be set with the finishing action.
- **Deleted:** nothing is deleted by a button. A task leaves the list when five newer tasks exist. Choices are cleared when a task is chosen, or when sharp pain is reported, or when a new choices request starts. A sharp pain or red-flag report also removes today's unfinished task.
- **Exported:** no export on this page.
- **Old records:** the last five tasks per subject are kept; older tasks drop off. The practice log and activity entries stay until the person deletes them elsewhere.

## Links to other apps' data

- Reads the last five Practice Log sessions of the subject to make choices (focus and notes). See [Practice Log](../../organise/practice-log/README.md).
- Writes to the Practice Log and the activity log. See [activity-log](../../personal/activity-log/README.md).
- Reads the subject's profile (level, goals, equipment, injuries) from the master subject store, which is not part of this folder.
