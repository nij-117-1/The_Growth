# Topic of the Day: architecture

## The parts

Pages (`webui/src/app/(authenticated)/learn/topic-of-the-day/`): four server components. Each loads the person's library with `loadTopicLibraryForCurrentUser()` and renders a client component:

- `page.tsx`: `TopicOfTheDayList` (the areas and the today panel).
- `[id]/page.tsx`: `BroadTopicView` (one area).
- `[id]/new/page.tsx`: `TopicOfTheDayForm` (a new topic in the area).
- `[id]/[topicId]/page.tsx`: `TopicDetail` (one topic). It also computes today's date with `dailyDate()`.

Client components (`webui/src/features/learning/topic-of-the-day/components/`):

- `TopicOfTheDayList.tsx`: the list of areas, add, rename and delete.
- `TodayPanel.tsx`: the "Get today's topic" buttons, the "Hide completed" filter, the "Last seven days" strip and the streak.
- `BroadTopicView.tsx`: the area's topics, with multi-select delete.
- `TopicOfTheDayForm.tsx`: the form (focus, level, context, user instructions).
- `TopicDetail.tsx`: the topic's sections, the focus editor and the done control.
- `DoneCheckbox.tsx`, `StudyLabel.tsx`, `EmptyState.tsx`: small parts.

Hooks (`hooks/`):

- `useScopedLibrary.ts`: holds the library for the active subject on the page.
- `useLocalDraft.ts`: keeps the form draft in the browser (key `learning.topic-of-the-day.form.v2`). This is a UI cache only.
- `useCancellableAction.ts`: runs a slow action and lets the person stop waiting (see the "Stopped waiting" message).

Server actions (`webui/src/features/learning/topic-of-the-day/actions.ts`, `"use server"`): return `{ ok, data }` or `{ ok: false, error }`.

Libraries (`webui/src/features/learning/topic-of-the-day/lib/`):

- `store.ts`: reads and writes the library for one person (`topic-of-the-day-library`), and requires the active subject.
- `library.ts`: pure edits (add, rename, delete, set done, set focus), the list of topics for an area, today's topic, and the scope rules.
- `schema.ts`: the topic schema and the model's instructions (`topicOfTheDayInstructions`, `topicOfTheDaySchema`).
- `persona.ts`: writes the teacher persona for an area (`generateBroadPersona`).
- `normalize.ts`: cleans the model's reply into a topic.
- `daily.ts`: today's local date as "YYYY-MM-DD".
- `progress.ts`: the study streak, the last seven days and the studied dates.
- `learning-list.ts`, `general-tasks.ts`: add, mark and remove the topic's task in the shared task lists.
- `abort.ts`: the cancel signal for a slow call.
- `validate.ts`, `text.ts`: input checks and text helpers.
- Tests: `inputs.test.ts`, `library.test.ts`, `library-rules.test.ts`, `progress.test.ts`, `scope.test.ts`, `store.test.ts`.

Options (`options.ts`): the level presets, the input limits, the form defaults, the storage name and the draft key. Types: `types.ts`.

## Limits

- Broader topic name: 100 characters.
- Focus: 200 characters.
- Level: 100 characters.
- Context: 500 characters.
- User instructions: 1000 characters.

Inputs are checked before any model call, so a bad form fails at once with "Check the form and try again." or a named limit message (for example "Focus must be 200 characters or fewer.").

## Request paths

Get today's topic:

```
Browser: "Get today's topic" for an area → generateTopicOfTheDayAction(broadId, form)
Server:  identity → form and id checks → master subject → read the area and its recent topics
         → if the area has no persona, write one (generateBroadPersona) and save it
         → topic call (default tier, topicOfTheDaySchema, today's date, the last 40 titles sent so the topic is new)
         → normalise → save the topic under the area → add the task to the shared lists
Browser: shows the topic, or the failure message
```

The model call runs before the save, so the library lock is not held during the call.

Mark done: `setTopicDoneAction(topicId, done)` sets `doneAt` to the current time, or removes it. The topic stays on today's list until the next day.

Change the focus: `updateTopicFocusAction(topicId, focus)` changes only the focus text. The topic content does not change.

Delete: `deleteTopicsAction(ids)` and `deleteBroadTopicAction(id)` remove records and their shared task entries.

## AI and external calls

What runs on the server:

- Area persona (default tier): one call when an area is added (`addBroadTopicAction`) or when an older area has none. Returns one line for the persona and a system prompt for the area's topics.
- Topic of the day (default tier, temperature 0.8): one call per topic. The prompt includes the area's persona, the focus, the level, the context, the person's instructions, the date, the last 40 titles (so a new day brings a new topic) and the five newest topics by name as reference.

What user data goes to the model: the area name, the focus, the level, the context, the instructions and the topic titles. The subject name is sent for the persona.

What comes back: a validated topic (title, why it matters, key ideas, explanation, worked example, starter question and today's task). Failures show the message on the panel or the form.

Stopping early: the person can stop waiting. The message says "Stopped waiting. The AI may still finish and save a new topic under this broader topic. Nothing from it is shown here; check the broader topic's list." The topic may still be saved.

## Connections to other apps

- Topics can be used as the source of a Maps & Skills map ("Map this") or a branch (import).
- Topics add a task to the shared lists in `learning-list.ts` and `general-tasks.ts`. The screens that read those lists were not traced.

## Open questions

- The exact sequence when a persona write fails was read from the comments only.
- The normalisation rules in `normalize.ts` were not read in full.
