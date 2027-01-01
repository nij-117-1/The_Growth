# Topic of the Day

## Summary

Topic of the Day gives the person one focused topic a day inside a broader area they study, with a short task to do that day. The person adds broader areas (for example "Biology"), asks for today's topic inside one, and marks it done. Each topic has a title, why it matters, key ideas, an explanation, a worked example, a question to think about, and a small task to try today.

The page title is "Topic of the Day". Each broader area's page is titled with its name. The topic page has the title "New topic" for the form.

Glossary used in this app:

- **Broader topic (area):** a subject the person studies, such as "Biology". It holds the focused topics and the teacher persona written for it.
- **Focus:** the specific topic inside the area, such as "Cell division". The person may type one or leave it to the model.
- **Level:** the level the topic is written for. Presets are "Beginner", "Intermediate", "Advanced", "Professional" and "Expert"; the person may type their own.
- **Today's topic:** the topic made for the current local date inside one area.
- **Studied today:** a topic marked done on the day it was made.

## Where it is reached

- Navigation board: Learn category, listed as `/learn/topic-of-the-day` (`webui/src/features/navigation/lib/app-categories.ts`).
- URLs:
  - `/learn/topic-of-the-day`: the list of broader areas, today's panel and the last seven days.
  - `/learn/topic-of-the-day/[id]`: one broader area, its topics, and the selection tools.
  - `/learn/topic-of-the-day/[id]/new`: the form for a new topic in that area.
  - `/learn/topic-of-the-day/[id]/[topicId]`: one topic, with its focus editor and done control.
- Page files: `webui/src/app/(authenticated)/learn/topic-of-the-day/page.tsx`, `.../[id]/page.tsx`, `.../[id]/new/page.tsx`, `.../[id]/[topicId]/page.tsx`. Each is a server component that loads the library for the current person. Pages are `force-dynamic`.
- Old addresses, from `webui/next.config.ts`: `/learning/topic-of-the-day/:path*` redirects permanently to `/learn/topic-of-the-day/:path*`.
- Links in: the Learn category, the Maps & Skills hub's "When to use a map" text, and the Maps & Skills point panel (the "Daily topics" link opens `/learn/topic-of-the-day?add=…`).
- Links out: "Map this" on a topic opens a Maps & Skills map from its content (`MapThisButton`).

## Sub-apps, tabs, and modes

- **Today panel** (`/learn/topic-of-the-day`): one "Get today's topic" button per area, the list of areas, and the streak and last-seven-days strip.
- **Broader topic view** (`/[id]`): the area's heading, its topics, and the selection tools (Select, Select all, Delete selected, Clear selection).
- **Topic form** (`/[id]/new`): the focus, level, context and instructions fields, and "Get topic of the day".
- **Topic detail** (`/[id]/[topicId]`): the topic's sections and the focus editor ("Edit focus", "Save focus").
- **Completed filter** (today panel): "Hide completed" or "View completed (n)".

## Access

- Every action (`generateTopicOfTheDayAction`, `setTopicDoneAction`, `updateTopicFocusAction`, `loadTopicLibraryAction`, `addBroadTopicAction`, `renameBroadTopicAction`, `deleteBroadTopicAction`, `deleteTopicsAction`) reads the identity on the server, and the library is read and written for that person only.
- The library is scoped to the active master subject. Areas and topics from another subject are kept out of the view and are not changed by a save (`keepOutOfScope`).
- With no active subject: "Choose a master subject on the Learn page."
- The model call is made with the person's own model profile.

## Exits and outcomes

- "Get today's topic" creates today's topic for the area and saves it under the area. Then the topic page opens from the panel.
- Marking a topic done adds it to "Studied today" and to the streak.
- Deleting an area asks first ("Delete this broader topic?"). Deleting topics asks first ("Delete the selected topics?") and "Delete this topic?" on the detail page.
- Topics can be added to the shared task lists when made (`lib/general-tasks.ts`, `lib/learning-list.ts`). Which screens show those lists was not traced (see Open questions).

## Open questions

- Whether a second topic can be made in the same area on the same day was not traced. The panel shows "Get today's topic" for each area, and "All of today's topics are done." appears when the done list is full.
- The streak label text (from `streakLabel` in `lib/progress.ts`) was not read.
- The shared task lists (`lib/general-tasks.ts`, `lib/learning-list.ts`) and the screens that read them were not traced.
- The Maps & Skills import reads Topic of the Day topics (`knowledge-map/lib/sources.ts`); its option list was not run.

## Index

- [architecture.md](architecture.md): the parts, the server actions, the library and the AI calls.
- [flow.md](flow.md): the panel, the area, the form, the topic and the deletes, with their on-screen text.
- [design.md](design.md): layout, patterns, and interaction rules.
- [data.md](data.md): the stored library and topic records.
- [requirements.md](requirements.md): the requirements and their status.

Related apps: [Maps & Skills](../maps-and-skills/README.md), [How to Be 1%](../how-to-be-1-percent/README.md), [Resource Suggestor](../resources/README.md), [Study Plan](../study-plan/README.md).

Shared architecture: [../../../webui/architecture.md](../../../webui/architecture.md).
