# Story Sayer: data

## 1. Story file (server)

- **Name in code:** user-data namespace `story-sayer` (`webui/src/features/learning/story-sayer/lib/store.ts`).
- **Storage:** the per-person JSON store (`USER_DATA_DIR`, or `DATA_DIR/user-data`), one file per person. The file holds one list, `threads`, of all the person's stories for every master subject.
- **Owner key:** the signed-in username.
- **Scope:** each story carries its master subject. Only stories of the active subject are listed or changed.
- **Limits:** 100 stories per person in total, across all subjects (`MAX_THREADS`). 12 chapters per story (`MAX_CHAPTERS`).
- **Write frequency:** on each start, add, rewrite, remove, grade, or delete. Each write is a locked read-then-write of the whole file.

### Fields of one story (`StoryThread`)

- `id`: text, a random id made on the server. Required.
- `masterSubjectId`: text, the subject the story belongs to. Required.
- `title`: text. The story's name, written by the model on the first chapter. Required.
- `style`: one of "Detective mystery", "Adventure quest", "Everyday workplace", "Science fiction". Chosen by the person at start. Required.
- `chapters`: a list of chapters, 1 to 12 in order. Required.
- `sched`: the review state, without the due date: `intervalDays` (number of days to the next review), `ease` (a number that changes how the interval grows), `repetitions` (count of successful recalls), `lapses` (count of recalls graded "Again"). Set by the shared scheduler. Required.
- `dueAt`: text, ISO date-time. When the story is next due for recall. Required. Set to one day after start, then by each grade.
- `lastReviewedAt`: text, ISO date-time, or empty. Set on each grade. Empty until the first grade.
- `createdAt`: text, ISO date-time. Required.
- `updatedAt`: text, ISO date-time. Set on each change to the story. The list is sorted by this field, newest first.

### Fields of one chapter

- `id`: text. Random id made on the server. Required.
- `parentId`: text or empty. The chapter this one is a subtopic of; empty for a new topic. Set by the person (the "Attach as" choice).
- `topic`: text, 2 to 160 characters. What the person asked for. Required.
- `notes`: text, up to 6000 characters. The person's own notes for this chapter, used as the source of the facts. Optional (empty by default).
- `title`: text. The chapter's short name, written by the model. Required.
- `bridge`: text. One plain sentence that connects this topic to what came before, written by the model. Required.
- `narrative`: text. The story prose for this chapter, written by the model. Required.
- `facts`: a list of 2 to 8 items, each with:
  - `fact`: text, a plain statement of a real fact, written by the model.
  - `quote`: text, one sentence from the narrative that the model says carries the fact.
  - `inStory`: true or false, set in code (true only if the quote appears in the narrative).
- `entities`: the new terms introduced by this chapter. Each with:
  - `name`: text, the real term (for example "Depends").
  - `kind`: text, a short kind label written by the model.
  - `meaning`: text, a plain meaning.
  - `persona`: text, the short character or object name used in the story. Fixed the first time the term appears.
- `links`: connections between terms, each with:
  - `from`: text, a term name.
  - `relation`: text, a short verb phrase.
  - `to`: text, a term name.
  - `why`: text, a short reason (may be empty).
- `questions`: 1 to 6 items, each with `question` and `answer` (both text).
- `nextTopics`: up to 4 text items, suggested next topics. Shown as "Go deeper" buttons.
- `createdAt`: text, ISO date-time. Required.

### Example

Example (made-up values, shortened):

```
{
  "id": "9d2b6e7a-1c4f-4b8e-a0d3-5e7f2a9c6b11",
  "masterSubjectId": "subject-example-1",
  "title": "The Request That Knocked",
  "style": "Everyday workplace",
  "chapters": [
    {
      "id": "c1",
      "parentId": null,
      "topic": "FastAPI",
      "notes": "",
      "title": "A Desk for Requests",
      "bridge": "FastAPI is the tool that receives requests and sends answers.",
      "narrative": "…",
      "facts": [{ "fact": "FastAPI reads Python type hints.", "quote": "…", "inStory": true }],
      "entities": [{ "name": "FastAPI", "kind": "framework", "meaning": "A Python web framework.", "persona": "the front desk" }],
      "links": [],
      "questions": [{ "question": "What does FastAPI read?", "answer": "Python type hints." }],
      "nextTopics": ["Dependency Injection"],
      "createdAt": "2027-01-02T10:00:00.000Z"
    }
  ],
  "sched": { "intervalDays": 1, "ease": 2.5, "repetitions": 0, "lapses": 0 },
  "dueAt": "2027-01-03T10:00:00.000Z",
  "lastReviewedAt": null,
  "createdAt": "2027-01-02T10:00:00.000Z",
  "updatedAt": "2027-01-02T10:00:00.000Z"
}
```

**Who sets each field:** the person sets `topic`, `notes`, `style`, and `parentId` (through the forms). The model writes the text fields (`title`, `bridge`, `narrative`, `facts`, `entities`, `links`, `questions`, `nextTopics`). The app sets `id`, `inStory`, the cast's canonical names, `sched`, `dueAt`, `lastReviewedAt`, and the times.

## 2. Review schedule (server)

- The grade buttons ("Again", "Hard", "Good", "Easy") call the shared scheduler. The scheduler sets `sched` and `dueAt`.
- "Again" is counted as a lapse. "Practice recorded. The review date did not change." appears when a grade does not move the date (an early practice).
- The Recall tab shows the interval each grade would give, before the person chooses.

## Lifecycle

- **Created:** on start (one story with one chapter). Each add creates one chapter.
- **Changed:** add (a new chapter); rewrite (the newest chapter replaced); remove (the newest chapter dropped, not the first, and not when it is the only chapter); grade (schedule and review date).
- **Deleted:** "Delete story" removes the whole story, its chapters, and its review history. There is no undo. The confirmation text says so.
- **Exported:** the Markdown copy or download from the story page. The Markdown holds the title, the cast, and for each chapter the title, bridge, narrative, key facts, and connections. Not the questions or review dates.
- **Old records:** kept until the person deletes them. The 100-story cap stops new starts, with the message "You have 100 stories. Delete one to start another."

## Links to other apps' data

- The review scheduler is shared with [Spaced Revision](../../remember/spaced-revision/README.md). Whether Spaced Revision shows these stories was not checked.
- The master subject is chosen on the Learn page (`/learn`), which is outside this catalogue's Create category. The story file stores only the subject's id.
