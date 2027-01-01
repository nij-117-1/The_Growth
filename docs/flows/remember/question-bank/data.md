# Question Bank: data

## Stored records

### Question records

- **Name**: memory questions (the question bank).
- **Storage**: one shared file, `memory-questions.json`, in the data folder (`DATA_DIR`, default `data`). Each record carries its owner and subject.
- **Owner key**: `owner`, set from the signed-in user's name on the server. Every read filters by owner.
- **Subject key**: `masterSubjectId`, set at creation from the active master subject. Reads also filter by the active subject.
- **Write frequency**: on generate (many at once), on add, on each answer in the quiz, on edit, on delete, and when missed items arrive from Spaced Revision.

Fields (source: `webui/src/features/learning/memory-questions/types/index.ts`):

- `id`: text. Made on create. App.
- `owner`: text. App.
- `masterSubjectId`: text or empty. App.
- `label`: text. The topic. Person types it, or it is taken from the first part of the content when empty (up to a fixed length with "…"). Limit 80 characters.
- `question`: text, 3 to 1000 characters. Person types it, or the model writes it.
- `answer`: text, 1 to 2000 characters. Person types it, or the model writes it. Shown as Markdown.
- `questionType`: text, optional. The type chosen when generating, or "Other" text (60 characters max). Person or model.
- `sourceKey`: text, optional. Links a question to the Spaced Revision item it came from, so it is not added twice. App.
- `box`: whole number, 0 to 5. The review level. 0 is new or just missed. App.
- `dueAt`: time (ISO text). When the question is next due. App.
- `timesAsked`: whole number, 0 or more. App.
- `timesCorrect`: whole number, 0 or more. App.
- `lastAskedAt`: time or empty. App.
- `reviewLog`: list, optional, newest last, capped at 100. Each entry: `at` (time), `correct` (yes or no), `early` (yes or no), and `attemptId` (optional text). App.
- `createdAt`, `updatedAt`: times. App.

Example (made-up values, labelled Example):

```json
{
  "id": "example-question-1",
  "owner": "example-user",
  "masterSubjectId": "example-subject",
  "label": "Water cycle",
  "question": "What process turns water vapour into liquid droplets in clouds?",
  "answer": "Condensation.",
  "questionType": "Recall (short answer)",
  "box": 2,
  "dueAt": "2027-01-08T09:00:00.000Z",
  "timesAsked": 3,
  "timesCorrect": 2,
  "lastAskedAt": "2027-01-01T09:00:00.000Z",
  "reviewLog": [{ "at": "2027-01-01T09:00:00.000Z", "correct": true, "early": false, "attemptId": "example-attempt-1" }],
  "createdAt": "2026-12-20T09:00:00.000Z",
  "updatedAt": "2027-01-01T09:00:00.000Z"
}
```

## Review rules (how fields change)

- Boxes and gaps: box 0 is due now; box 1 is due after 1 day; box 2 after 3 days; box 3 after 7 days; box 4 after 14 days; box 5 after 30 days. These are the fixed values in `review.ts`.
- A correct answer moves the box up by one, up to 5. A miss moves it to box 0, and the question is due again straight away.
- An early correct answer (before `dueAt`) does not move the box or `dueAt`. An early miss counts as a real miss and resets the box.
- Each answer adds a `reviewLog` entry. The log keeps the newest 100.

## Lifecycle

- **Created**: on generate (box 0, due now), on add (box 0, due now), or when a missed Spaced Revision item arrives (`sourceKey` set).
- **Changed**: on each quiz answer (box, `dueAt`, counts, log); on edit (question and answer text only; the history and schedule are kept).
- **Deleted**: on delete from the question page. The record is removed from the file.
- **Exported**: none in this app.
- **Duplicates**: when generating, a question with the same normalised text within the same topic is dropped; so are empty answers.
- **Old records**: questions saved before `questionType`, `reviewLog`, or `sourceKey` existed still load; the fields are optional.

## Links to other apps' data

- Spaced Revision writes missed items here and reads due counts for Today. See [Spaced Revision data](../spaced-revision/data.md).
- Memory Drills' "use it on something of yours" writes questions here. See [Memory Drills data](../memory-drills/data.md).
- The Memory Quiz reads and answers these questions. See [Memory Quiz](../memory-quiz/data.md).
