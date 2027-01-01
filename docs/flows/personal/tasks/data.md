# Tasks: data

## Stored records

### 1. Task document (`tasks`)

- Storage: one per-user JSON file, `tasks.json`, in the user-data folder under `DATA_DIR`. Namespace `tasks`.
- Owner key: the username from the session on the server.
- Written by: the Tasks page through batched operations (add, change, remove, save or delete a project or label), and by the note sync.
- Read by: the Tasks pages, the dashboard and other apps that show open tasks.
- Write frequency: each change in the browser, sent in small batches (up to 100 operations a request).
- The document has three lists: `tasks`, `projects` and `labels`.

Fields of one task (from `Task` in `webui/src/features/tools/tasks/types.ts`):

- `id`: text. Required. Set by the app.
- `title`: text, trimmed, up to 200 characters for a task typed in quick add. Required. Set by the person.
- `notes`: text. Optional, may be empty. Set by the person.
- `dueDate`: day text YYYY-MM-DD, or empty. Set by the person (chips or date field) or by a repeat. A repeat moves it to the next date.
- `priority`: whole number 1 to 4. Default 4. Set by the person.
- `projectId`: text, or empty. Must be the id of a project to show a name. Set by the person.
- `labelIds`: list of label ids. Set by the person.
- `subtasks`: list of items, each with `id`, `title` (text) and `completed` (yes or no). Set by the person.
- `recurrence`: one of `none`, `daily`, `weekly`, `monthly`, `yearly`. Default `none`. Set by the person.
- `reminderAt`: date-time text in ISO form, or empty. Set by the person through text such as "In 1 hour".
- `completed` and `completedAt`: yes or no, and a date-time or empty. Set by the app when the task is ticked.
- `lastDoneAt`: date-time text, optional. Set by the app when a repeating task finishes a round.
- `createdAt` and `updatedAt`: date-time text. Set by the app.
- `source` (optional): for a task from a to-do line in a note. Holds `type` ("note"), `path` (the note's path), `key` (the line's hidden key), `text` (the line's text at the last sync) and `checked` (yes or no, at the last sync).
- `topicId` (optional): set when the task mirrors a topic from another app. Set by that app.

Example (made-up values, labelled "Example"):

```
Example:
{
  "id": "t8k2m1",
  "title": "Call Ravi",
  "notes": "",
  "dueDate": "2026-01-11",
  "priority": 1,
  "projectId": "p-work",
  "labelIds": ["l-phone"],
  "subtasks": [],
  "recurrence": "none",
  "reminderAt": null,
  "completed": false,
  "completedAt": null,
  "createdAt": "2026-01-10T08:30:00.000Z",
  "updatedAt": "2026-01-10T08:30:00.000Z"
}
```

Project and label (from `NamedItem`): `id` (text), `name` (text, up to the project name limit), `createdAt` (date-time text). A project or label name must be unique in its list; the sidebar says "A project named “…” already exists." when a name is taken.

### 2. Note links

- A to-do line in a note, such as `- [ ] Send the agenda ^<key>`, is matched to a task with the same `source.key`. The note is stored as a file in the notes folder (see `../notes/data.md`). The Tasks document keeps only the link details.

## Lifecycle

- **Created**: by the quick-add box, the paste prompt, a to-do line in a note, or a mirror from another app.
- **Changed**: each edit saves the changed fields; repeating tasks move their date on completion and keep the previous completion time in `lastDoneAt`.
- **Deleted**: by Delete task or bulk delete (the task and its subtasks go). Deleting a project or label removes it from the lists. Whether tasks that used it keep a dangling id was not confirmed.
- **Completed tasks** stay in the document and appear in Completed.
- **Exported**: not checked.
- **Old records**: not trimmed by any code read. The size limit on the number of tasks was not found.

## Links to other apps' data

- **Notes**: to-do line links (see above).
- **Daily Schedule**: its own store, not merged with tasks (see `../daily-schedule/data.md`). The store behind the Reminders tool was not read.
