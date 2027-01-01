# Topic of the Day: data

## Stored records

### 1. The topic library

- Name: the per-user data namespace `topic-of-the-day-library`, one file per person holding `{ broadTopics: [...], topics: [...] }`. Source: `webui/src/features/learning/topic-of-the-day/options.ts` (`TOPIC_LIBRARY_NAMESPACE`), `lib/store.ts`, `webui/src/features/user-data/lib/user-data-store.ts`.
- Location: `<USER_DATA_DIR>/<username>/topic-of-the-day-library.json`. The folder is the user-data folder under the app data folder (`DATA_DIR`). Setting names are described in the shared architecture page.
- Owner key: the username from the server identity.
- Scope key: `masterSubjectId` on each area and topic. Items from another subject are kept out of the view and are not changed by a save.
- Write frequency: each area add, rename, delete; each topic made, marked done, focus change or delete.
- Writes use the user-data store's update with a lock; the model call is made outside the lock.

Fields of an area (`BroadTopic`):

- `id`: text, required. Made on the server.
- `name`: text, 1 to 100 characters, required ("Broader topic" is the label in the error).
- `masterSubjectId`: text, optional. Untagged areas belong to the oldest subject.
- `persona`: one line, optional. Who the teacher is and how they teach. Written by the model when the area is made, or later if missing.
- `systemPrompt`: text, optional. The instructions every topic under this area is written with.

Fields of a topic (`SavedTopic`):

- `id`: text, required. Made on the server.
- `broadId`: the area the topic belongs to.
- `masterSubjectId`: text, optional.
- `date`: "YYYY-MM-DD" in the server's local time (`dailyDate`).
- `title`: text. The topic's name.
- `focus`: text, up to 200 characters. Set by the person or the model.
- `level`: text, up to 100 characters, optional. The level used to make the topic. Older topics may not have it.
- `whyItMatters`: text.
- `keyIdeas`: a list of text.
- `explanation`: text.
- `workedExample`: text.
- `starterQuestion`: text. The question to think about.
- `tryToday`: text. The small task.
- `createdAt`: a number (milliseconds since 1970).
- `doneAt`: a number (milliseconds), optional. Present when marked done; absent when not done.

Other inputs the person types (not stored on their own): the context (up to 500 characters) and the user instructions (up to 1000 characters) are sent to the model with the topic request and stored only as part of the form draft in the browser.

Example record (made-up values, labelled Example):

```
Example topic library
  broadTopics:
    - id: "broad-example-1", name: "Biology", masterSubjectId: "subject-example-1",
      persona: "A patient biology teacher who uses everyday examples.", systemPrompt: "..."
  topics:
    - id: "topic-example-1", broadId: "broad-example-1", date: "2026-05-01",
      title: "Cell division", focus: "Cell division", level: "Beginner",
      whyItMatters: "...", keyIdeas: ["...", "..."], explanation: "...", workedExample: "...",
      starterQuestion: "...", tryToday: "...", createdAt: 1777622400000, doneAt: 1777636800000
```

### 2. The browser draft (not stored on the server)

- Name: the form draft key `learning.topic-of-the-day.form.v2` in the browser's local storage. It keeps the focus, level, context and instructions while the person types.
- Cleared by "Reset topic form" and when the topic is saved.
- Source: `options.ts` (`TOPIC_OF_THE_DAY_FORM_KEY`), `hooks/useLocalDraft.ts`.

### 3. Shared task lists

- Each topic adds one task to two shared lists when it is made: `lib/general-tasks.ts` and `lib/learning-list.ts`. Marking the topic done or deleting it updates or removes those entries.
- The shape of those entries and the screens that read them were not traced.

## Lifecycle

- Areas are added, renamed and deleted by the person.
- Topics are made for a date, kept, and may be deleted. Older topics stay until deleted.
- The persona is kept with its area and used for later topics.
- A deleted area removes its topics and their task entries.

## Links to other data

- Maps & Skills can import a topic (`knowledge-map/lib/sources.ts`). The map stores the topic's source as a reference; the topic is not changed.
