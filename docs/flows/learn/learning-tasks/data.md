# Learning Tasks: data

## Records the app reads or writes

- **Saved task list**
  - Storage: a JSON file in the learner's user data folder: `<user data>/<username>/learning-tasks.json` (namespace `learning-tasks`, from `LIST_NAMESPACE` in `features/learning/learning-tasks/lib/store.ts`). The user data folder is `USER_DATA_DIR` when set, otherwise `user-data` under `DATA_DIR`.
  - Owner key: the signed-in username, set by the server from the session. Tasks are filtered to the current master subject when read.
  - Write frequency: each add, mark done, remove, move, and each batch added.
- **Generate Tasks draft**
  - Storage: a JSON file in the same folder: `<user data>/<username>/learning-tasks-generator.json` (namespace `learning-tasks-generator`, from `DRAFT_NAMESPACE`). It holds the form and the batch waiting for review.
  - Owner key: as above.
  - Write frequency: each form change and each batch change.
- **Task Guide draft**
  - Storage: browser local storage, key `learning.guides.task.v1` (from `GuideTaskPage.tsx`, `STORAGE_KEY`).
  - Owner key: the browser.
  - Write frequency: each form change.
- **Task Guide results**: not stored in the files read; they are shown on the page.

## Fields of the Generate Tasks form (`TaskFormValues`)

- **subject**: text. "Subject". Required. The subject or area to learn (placeholder "e.g. FastAPI").
- **goal**: text. "Your goal". Required (placeholder "e.g. Build production-grade Python APIs").
- **currentLevel**: one of `Beginner`, `Intermediate`, `Advanced`, `Professional`, `Expert`. "Current level".
- **count**: whole number from 1 to 10. "Number of tasks".
- **instructions**: text, optional. "Instructions (optional)".

## Fields of a generated task (`GuideTask`)

- **title**: text. Set by the model.
- **description**: text, short Markdown, ending with a "Done when:" line. Set by the model.
- **difficulty**: text. "Easy", "Medium", or "Hard", relative to the current level. Set by the model.
- **learningOutcomes**: list of text. Concepts the task reinforces. Set by the model.
- **estimatedHours**: whole number or empty. Set by the model.

## Fields of a generator result (`GuideTaskResult`)

- **mentorFeedback**: text from the model.
- **tasks**: list of generated tasks.

## Fields of a saved task (`LearningTask`)

- All fields of a generated task, plus:
- **id**: text. Set by the server when added.
- **done**: true or false. False when added. Set by the person (mark done).
- **addedAt**: ISO date text. Set by the server when added.
- **masterSubjectId**: optional text. The subject the task was saved under. Missing on older records.

## Example (made-up values, labelled Example)

```
{
  "id": "example-task-1",
  "title": "Example task: build a small API",
  "description": "Example description.\n\nDone when: the example endpoint returns a reply.",
  "difficulty": "Medium",
  "learningOutcomes": ["Example concept"],
  "estimatedHours": 3,
  "done": false,
  "addedAt": "2027-01-01T09:00:00.000Z",
  "masterSubjectId": "example-subject"
}
```

## Lifecycle

- **Created:** when a task is added by hand, or when selected tasks from a batch are added.
- **Changed:** mark done or open, and moves in the saved order.
- **Deleted:** Remove deletes one task. Clear all clears the generator form, not the list.
- **Exported:** not exported by this app; the Task Guide's copy and download produce text only.
- **Draft:** the generator draft holds the form and the batch, and is replaced when they change.
- **Old records:** tasks saved before master subjects have no `masterSubjectId`.

## Links to other apps' data

- None. Learning Tasks reads no other app's records.

## Open questions

- The limits on task title and description length were not read in full.
- The Task Guide draft is in the browser; whether it is also kept on the server was not checked.
