# Memory Quiz: data

## Stored records

### 1. Question records (read and updated)

- The quiz reads and updates the question bank. Its full field list is in [Question Bank data](../question-bank/data.md).
- **Storage**: `memory-questions.json` in the data folder (`DATA_DIR`).
- **Owner key**: `owner` (the signed-in user). **Subject key**: `masterSubjectId` (active subject).
- **Fields the quiz changes on each answer**:
  - `box` (0 to 5).
  - `dueAt` (time): moved only for an on-time answer, or a miss. An early correct answer leaves it as it was.
  - `timesAsked` (whole number): goes up by one on each recorded answer, early or on time (not on Skip). Source: `lib/review.ts` (`applyAnswer`, `applyReview`).
  - `timesCorrect` (whole number): goes up on a knew answer.
  - `lastAskedAt` (time).
  - `reviewLog`: a new entry with `at`, `correct` (yes or no), `early` (yes or no), and `attemptId`. Capped at 100 entries.
- Write frequency: once per recorded answer (knew or missed).

Example of the change after one knew answer (made-up values, labelled Example):

```json
{
  "box": 2,
  "dueAt": "2027-01-04T09:00:00.000Z",
  "timesAsked": 4,
  "timesCorrect": 3,
  "lastAskedAt": "2027-01-01T09:00:00.000Z",
  "reviewLog": [{ "at": "2027-01-01T09:00:00.000Z", "correct": true, "early": false, "attemptId": "example-attempt-2" }]
}
```

### 2. Session counts (browser only)

- **Name**: quiz session counts.
- **Storage**: session storage in the browser, under a fixed key for the quiz. Lives for the browser tab only.
- **Owner key**: none. It belongs to the tab.
- **Fields**: `knew` (whole number), `missed` (whole number), `skipped` (whole number).
- **Write frequency**: on each button press (knew, missed, or skip).
- Storage can be blocked (private mode); then the counts read as zero.

### 3. Attempt id (in the request)

- Each recorded answer sends an `attemptId` (text, at least 8 characters). It is stored in the review log entry so a retry is not counted twice.

### 4. Topic summary (computed, not stored)

- For the topic chooser: for each topic, its name, the number of questions, and how many are due. Computed on each page load from the question bank (`summariseTopics`).

## Lifecycle

- **Created**: nothing is created by the quiz.
- **Changed**: question records change on each recorded answer (see above). Session counts change on each button press.
- **Deleted**: nothing is deleted by the quiz.
- **Reset**: session counts reset when the tab is closed, or by the quiz's own reset.
- **Exported**: none.

## Links to other apps' data

- Question records come from the Question Bank, Spaced Revision (missed items), and Memory Drills (own items). See [Question Bank data](../question-bank/data.md).
