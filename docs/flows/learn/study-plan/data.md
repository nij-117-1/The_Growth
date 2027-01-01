# Study Plan: data

## Stored records

### 1. Roadmaps

- Name: roadmap documents.
- Storage: one JSON file, `roadmaps.json`, in the app data folder (`DATA_DIR`, default `data` under the webui project). The file holds `{ "roadmaps": [...] }`. The reader also accepts a bare array from older versions. Source: `webui/src/features/learning/roadmap/lib/db.ts`, `webui/src/lib/data-dir.ts`.
- Owner key: the username from `validateIdentity()` on the server. The browser never sends the owner.
- Scope: a roadmap appears only when its `masterSubjectId` matches the active master subject. Roadmaps saved before master subjects have no `masterSubjectId`; for them the active subject's legacy id is used (`features/master-subject/lib/scope.ts`, `recordSubjectId`).
- Write frequency: on create, on each node change (tick, rename, add, remove after the undo window), on each subpoint generation, on delete, and on a "Retry save".
- Writes are atomic (temporary file, then rename) and run under a file lock (`withFileLock`, `writeJsonAtomic`).
- Limit: 200 points across all depths in one roadmap (`MAX_ROADMAP_NODES`). Generation stops adding past this.

Fields of a roadmap:

- `id`: text. Unique id made on the server with `crypto.randomUUID()`. Required.
- `owner`: text. The username of the person who made it. Required. Set by the server.
- `masterSubjectId`: text, optional. The master subject the roadmap belongs to. Set on create and kept fixed after that.
- `subject`: text, required, at least one character. The skill or topic name, for example "UI/UX Design". The create form limits it to 200 characters (`RoadmapRequestSchema`).
- `start_level`: text, required. Shown as a badge. The choices are Beginner, Intermediate, Advanced, Professional, Expert.
- `target_level`: text, required. Same choices as `start_level`.
- `mode`: text, required. The choices are `detailed` and `short`. Shown as a badge.
- `persona_style`: text. The choices are `industry expert`, `academic`, `teacher` and `friendly mentor`. Set by the person.
- `user_instructions`: text. Optional notes from the person. Up to 2000 characters at generation time (`RoadmapRequestSchema`). Set by the person.
- `persona`: text. The expert persona written by the model, shown as "How the AI was asked to write this roadmap". Set by the model, or empty for a hand-made roadmap.
- `main_topics`: a list of main points (see below). Required. Can be empty.
- `createdAt`: a time stamp (ISO text). Set by the server on create.
- `updatedAt`: a time stamp (ISO text). Set by the server on each change. Used to sort the list, newest first.

Fields of a main point (an item in `main_topics`):

- `id`: text. Unique id. Made by the server on create; made by the browser for a point added on the detail page, so the screen and the saved copy match.
- `title`: text, at least one character. Set by the person, or by the model on generation.
- `done`: true or false. Set by the person. Ticking a point ticks all the points under it.
- `milestone`: text, optional. The "Done when" sentence. Set by the model when subpoints are generated. Missing on points without generated subpoints.
- `subtopics`: a list of subpoints. Empty when there are none. Filled with an empty list when an older record has none.

Fields of a subpoint (and of its own children, at any depth):

- `id`: text. Unique id.
- `title`: text, at least one character. Set by the person or the model.
- `done`: true or false. Set by the person.
- `subtopics`: a list of subpoints, one level down. Empty by default.

Example record (made-up values, labelled Example):

```
Example roadmap
  id: "3f2a9c10-0000-4000-8000-000000000001"
  owner: (the signed-in username)
  masterSubjectId: "subject-example-1"
  subject: "Data Visualisation"
  start_level: "Beginner"
  target_level: "Intermediate"
  mode: "short"
  persona_style: "teacher"
  user_instructions: "Focus on charts for business reports."
  persona: "You are a patient teacher who explains each chart type with one example."
  main_topics:
    - id: "m1", title: "Chart types", done: true, milestone: "Explain when to use a bar chart against a line chart.",
      subtopics:
        - id: "s1", title: "Bar charts", done: true, subtopics: []
        - id: "s2", title: "Line charts", done: false, subtopics: []
    - id: "m2", title: "Colour and labels", done: false, subtopics: []
  createdAt: "2026-01-05T09:00:00.000Z"
  updatedAt: "2026-01-06T18:30:00.000Z"
```

### 2. Create draft (in the browser only)

- Name: `learning.roadmap.create.v1` (browser local storage).
- Holds: the form values (subject, start_level, target_level, mode, persona_style, user_instructions) and the last generated points and persona.
- Cleared when the roadmap is created.
- Not sent to the server until "Create Roadmap" is pressed.

### 3. Mind map view choice (in the browser only)

- Name: `roadmap-view` (browser local storage). Value `list` or `map`. Set by the "List" and "Mind map" buttons.

### 4. Daily Plan form (in the browser only)

- Name: `learning.guides.daily-plan.v1` (browser local storage). Holds the form values below and the last result.
- Fields (from `DailyPlannerFormSchema`, `webui/src/features/learning/guides/types/index.ts`):
  - `master_topic`: text, required, up to 200 characters. "Master Topic".
  - `subtopic_preference`: text, up to 500 characters, optional. "Subtopic Preference (optional)".
  - `user_level`: one of the three levels Beginner, Intermediate, Advanced (stored in lower case). "Your Level".
  - `target_mastery`: one of Familiarity, Competency, Expert-Level Troubleshooting, Architectural Design. "Target Mastery".
  - `existing_knowledge`: text, up to 2000 characters, optional. "What You Already Know (optional)".
  - `learning_focus`: one of Practical, Debugging, Theoretical, Project-Based, or Random. "Learning Focus".
  - `history`: text, up to 2000 characters, optional. "Previous Session Context (optional)". Filled by "Finished this? Plan the next session".
  - `minutes_available`: one of 30, 60, 120, 240 minutes (stored as text). "Time today".
- Nothing from this form is stored on the server. The model receives the values when a plan is generated.

### 5. What To Do Now draft (on the server, per person and per master subject)

- Name: namespace `what-to-do-now-<master subject id>` in the per-user data store (`USER_DATA_DIR`, or `user-data` under `DATA_DIR`), one JSON file per person and namespace. Source: `webui/src/features/learning/what-to-do-now/lib/store.ts`, `features/user-data/lib/user-data-store.ts`.
- Owner key: the username from the server identity.
- Write frequency: on each save of the form or the result.
- Fields:
  - `form`: an object with `goals` (text, up to 2000 characters), `dateTime` (text, up to 40 characters, optional), `situation` (text, up to 2000 characters), `extraInfo` (text, up to 1000 characters, optional). Set by the person.
  - `result`: the last plan, or empty. Holds `timeContext` (text), `doNow` (one to three actions), `avoid` (a list of text), `nextCheckpoint` (text), `generatedAt` (time, optional), and `basis` (the form values the plan was made from).
  - `doNow` entry: `action` (text), `goal` (text), `reason` (text), `minutes` (a number, or empty), `done` (true or false, set by the person).
  - `masterSubjectId`: the subject id the draft belongs to. Set by the server.
  - `savedAt`: a time stamp. Set by the server on write.

### 6. Activity-log entry (written to the shared activity log, not to roadmaps)

- Written by `toggleNodeAction` (`webui/src/features/learning/roadmap/actions/node-ops.ts`) through `recordLearning` (`webui/src/features/learning/lib/activity.ts`).
- Key: `learning:roadmap:<roadmap id>:<path>`, where the path is the ids from the main point down to the point, joined by `/`, and cut to 180 characters.
- Source "learning", area "knowledge", proof "self", label "Roadmap point". The label is fixed; no point title is written.
- Day: the day of the tick. When a point is marked not done, the entry is removed.
- Not written by add, rename, remove, or the generation actions.

## Lifecycle

- Created: a roadmap on "Create Roadmap". A draft on each change in the create dialog (browser).
- Changed: on each node action, on generation, on save retry.
- Deleted: on "Delete" in the roadmap delete dialog (the whole roadmap, permanently). A point or subpoint is deleted by its own action after the 8-second undo window, or at once when the person leaves the page during that window.
- Exported: "Copy as Markdown" copies the roadmap to the clipboard. Nothing is stored.
- Old records: a roadmap saved before the subpoint tree existed is read with an empty `subtopics` list on each point. A roadmap without `masterSubjectId` is shown under the active subject through the legacy rule. Its data is not rewritten until it is next saved.
- What To Do Now: the draft is replaced by each save. Its result is replaced by each new plan.

## Links to other apps' data

- What To Do Now reads the roadmaps (through `listRoadmapsAction`) to build "subject: next open point" lines. It does not write to roadmaps.
- The master subject choice is read from the master subject store (`features/master-subject`). Study Plan does not change it.
