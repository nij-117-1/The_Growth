# Project Recommender: data

## Stored records

### 1. Saved projects (server)

- **Name in code**: the saved projects file (`webui/src/features/learning/projects/lib/db.ts`).
- **Storage**: one file for all accounts, `learning-projects.json`, in the app data folder (`DATA_DIR`). Its content is `{ "projects": [...] }`. Writes go through one queue, then a file lock, then an atomic write. An unreadable file is not overwritten.
- **Owner key**: the signed-in username on each project (`owner`).
- **Subject key**: the master subject on each project (`masterSubjectId`), set when the project is saved and fixed after that.
- **Write frequency**: on each save, status change, edit, comment, delete and undo.
- **Limits in code**: title up to 200 characters; description up to 2,000; each list up to 50 items of up to 300 characters; comments up to 2,000 characters; estimated hours a whole number from 1 to 10,000. No limit on the number of projects was found.

Fields of one saved project (`SavedProjectSchema`):

- `id`: text. Set by the server on save. Required.
- `owner`: the signed-in username. Set by the server. Required.
- `masterSubjectId`: text, optional. Set by the server from the active subject.
- `title`: text, 1 to 200 characters. Set from the idea, or typed by the person when edited. Required. Error: "Title is required" on edit.
- `description`: text, up to 2,000 characters. Set from the idea or edited.
- `key_concepts`: list of up to 50 texts. Set from the idea, or one per line when edited.
- `estimated_hours`: whole number from 1 to 10,000, or empty. Set from the idea, or typed when edited.
- `prerequisites`, `deliverables`, `stretch_goals`: lists of up to 50 texts each.
- `comments`: list of comments. Each comment has `id`, `text` (1 to 2,000 characters, trimmed), and `createdAt`. Set by the person.
- `status`: one of `not_started` (Not started), `in_progress` (In progress), `done` (Done). Default Not started. Set by the person.
- `completedAt`: a time, or empty. Set by the server when the status becomes Done, and cleared when it changes away from Done.
- `createdAt` and `updatedAt`: times. Set by the server.

### 2. Ideas and form on the Generate tab (this browser)

- **Name in code**: the key `learning.projects.generate.v2` in the browser's local storage. Written with a short delay after each change.
- **Stored values**: the form (topic, size, difficulty, number, custom instructions) and the session: the batches of ideas (each with its advice and repeat count) and the list of rejected ideas (title and reason).
- **Owner key**: none. It belongs to the browser, not the account. Another browser does not see it.
- **Write frequency**: each change to the form or the ideas.
- **Limits**: rejected ideas are sent to the model at most 20 at a time, with titles cut to 120 characters.

### 3. Blueprint form and result (this browser)

- **Name in code**: the key `learning.guides.project-blueprint.v1` in the browser's local storage.
- **Stored values**: the four form fields and the last result.
- **Owner key**: none. Belongs to the browser.

### Reasons for rejection (fixed list)

- `too_easy` shown as "Too easy"; `too_hard` as "Too hard"; `off_topic` as "Not what I want"; `known` as "I already know this".

### Example saved project (made-up values)

```json
{
  "id": "example-project-1",
  "owner": "example-user",
  "masterSubjectId": "example-subject",
  "title": "Build a CLI expense tracker",
  "description": "A small command-line tool that records spending and totals it by week.",
  "key_concepts": ["File handling", "Argument parsing"],
  "estimated_hours": 12,
  "prerequisites": ["Basic Python"],
  "deliverables": ["Working CLI tool", "A README with examples"],
  "stretch_goals": ["Export to CSV"],
  "comments": [{ "id": "example-comment-1", "text": "Finished the parser first.", "createdAt": "2026-02-14T10:00:00.000Z" }],
  "status": "in_progress",
  "completedAt": null,
  "createdAt": "2026-02-10T09:00:00.000Z",
  "updatedAt": "2026-02-14T10:00:00.000Z"
}
```

### What is not stored on the server

- The model's raw reply for ideas is not stored. Only the ideas the person saves are written to the saved list.
- Titles already shown are not stored; they are sent with each request only.

## Lifecycle

- **Created**: a project on "Save project" or "Save all" (from Generate), or "Save to My Projects" (from Blueprint). Titles already in the list for the same subject are skipped.
- **Changed**: by edit, status change, comments. Each change replaces the project's record in the file.
- **Deleted**: by "Delete" (two taps). Undo restores the project from the copy the page holds for about eight seconds; a restore fails if a project with the same id is already back.
- **Exported**: "Copy brief" copies a text summary of one idea (generate tab). Nothing is downloaded.
- **Old records**: projects saved before the status field existed are read as Not started. Older generate sessions with a different shape are ignored.
