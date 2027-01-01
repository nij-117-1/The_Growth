# Course Builder: data

## Stored records

### 1. The saved course (in this browser or the person's session)

- Name: `learning.explainer.atoz.v1` (browser local storage, managed by the shared persisted-form hook). Inside a session the data is kept in the active server session instead. The draft status line says which.
- Owner key: none on the server.
- Write frequency: each outline change, each chapter written, each note typed (the note is saved as it is typed), each reset or clear.
- Limit: the topic is limited to 200 characters; the note to 1000; the outline to 12 entries (`OUTLINE_MAX`); an entry title to 200 characters (`TITLE_MAX`).
- Holds: the form values, the course, and the last result.

Fields of the saved course (type `CourseState` in `lib/course-state.ts`, extended from `TutorialState`):

- `topic`: text, 1 to 200 characters, required. The subject. Set by the person.
- `expertise_level`: text, required. The level chosen. Set by the person.
- `explanation_style`: text, required. The style chosen. Random is resolved before the request, and the resolved style is saved.
- `prerequisites`: a list of text. "Before you start". Set by the model at outline time.
- `outline`: a list of chapter titles. Kept in step with `entries`. Written for older readers.
- `chapters`: a list of chapter objects, one for each read entry, in order. Kept in step with `entries`.
- `entries`: a list, optional. Each entry holds:
  - `title`: text, 1 to 200 characters, required. Set by the model, or by the person when renamed or added.
  - `status`: one of `pending`, `skipped`, `read`. Set by the app and the person.
  - `chapter`: a chapter object, present only when `status` is `read`.
- `next_request`: text, up to 1000 characters, optional. The note for the next chapter. Set by the person. Cleared after a "Write chapter" uses it.

Fields of one chapter (type `TutorialChapter`, from the chapter response and the request):

- `technical_explanation`: text. The chapter text in Markdown, about 250 to 450 words. Set by the model.
- `key_terms`: a list of text, at least one. Set by the model.
- `mental_model_analogy`: text. The analogy. Set by the model.
- `title`: text. The chapter title when it was written. Set by the app.
- `learner_request`: text, up to 1000 characters. The note used for this chapter. Set by the app from the person's note.

Example record (made-up values, labelled Example):

```
Example saved course
  topic: "Git rebasing"
  expertise_level: "beginner"
  explanation_style: "practical"
  prerequisites: ["Basic commands: commit, branch, merge"]
  entries:
    - title: "What a commit history is", status: "read",
      chapter: { technical_explanation: "...", key_terms: ["commit", "parent"], mental_model_analogy: "...", title: "What a commit history is", learner_request: "" }
    - title: "Why rebase instead of merge", status: "pending"
    - title: "Interactive rebase in practice", status: "skipped"
  next_request: "Show a small example with a branch of three commits."
```

### 2. Sessions (shared)

- Saved sessions use the shared session store with the tool id `learning.course-builder`. The format was not read.

## Lifecycle

- Created: a course when the outline is made. A chapter when it is written.
- Changed: outline edits, chapter writes, skips, and note edits.
- Deleted: "Start new course" replaces the course (after a confirm when chapters were read). "Reset to defaults" and "Clear saved draft" clear the saved draft.
- Exported: "Copy Markdown" and "Download .md" produce Markdown with the topic as the title, the outline under "## Outline", and each read chapter as "## Chapter {n}: {title}". Nothing is stored on the server.
- Old records: a saved course with only `outline` and `chapters` loads with its first N entries read and the rest pending (`getEntries`). A saved value with the old one-shot shape is ignored and the empty state shows.

## Links to other apps' data

- None. The app does not read or write other apps' records.
