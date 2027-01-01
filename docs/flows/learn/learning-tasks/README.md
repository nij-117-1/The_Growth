# Learning Tasks

Learning Tasks keeps a list of practical study tasks for the learner's current subject and tracks which ones are finished. It also has two ways to ask the AI model for tasks toward a goal: a generator that adds selected tasks to the list, and a Task Guide that gives mentor feedback and next tasks.

## Summary

- **My Tasks**: the learner's own list of tasks for the current master subject. Each task can be marked done, expanded to see its description, learning outcomes, difficulty, and estimated hours, and removed. The list can be filtered and sorted.
- **Generate Tasks** (`/learn/tasks/new`): a form that asks the AI model for a set of tasks toward a goal. The learner reviews the batch, keeps the tasks they want, and they are added to My Tasks.
- **Task Guide** (tab on `/learn/tasks`): a form that asks a mentor (the AI model) what the learner has done and what they aim for, and returns mentor feedback and next tasks. Its description says the tasks can be added to My Tasks, but no add control was found in the files read (see [requirements.md](requirements.md)).
- The learner's list and the generator's draft are stored in the learner's data folder, separately for each master subject. The Task Guide's form draft is kept in the browser.

## Where it is reached

- Navigation: the Learn category, listed as **Learning Tasks** in [docs/APP_CATALOGUE.md](../../../APP_CATALOGUE.md) under "Learn (15)", in the **Tools** group. The catalogue route is `/learn/tasks`.
- URLs:
  - `/learn/tasks`: the hub with two tabs (page file `webui/src/app/(authenticated)/learn/tasks/page.tsx`). The page title is "Learning Tasks".
  - `/learn/tasks/new`: the generator page, titled "Generate Tasks" (page file `webui/src/app/(authenticated)/learn/tasks/new/page.tsx`).
- Redirects from old addresses: none found in the code read.

## Sub-apps, tabs, and modes

- **My Tasks** (tab): the saved tasks for the current subject. Shares the subject's list with Generate Tasks.
- **Task Guide** (tab): the mentor form and its feedback. Its own feature folder (`webui/src/features/learning/guides/`). It does not share the My Tasks list in the code read.
- **Generate Tasks** (route `/learn/tasks/new`, not a tab): the generator, which adds tasks to My Tasks. It is the only route that adds generated tasks to the list.

## Access

- The Learn layout calls `validateIdentity` before any Learn page renders.
- The list and the generator actions (`webui/src/features/learning/learning-tasks/actions.ts`) read the signed-in identity and the current master subject on the server. The Task Guide action (`guideTaskAction` in `webui/src/features/learning/guides/actions/task.ts`) calls `validateIdentity` too.
- When no master subject is chosen, My Tasks says "No master subject yet" and "Choose one on the Learn page", with a link to `/learn`.

## Exits and outcomes

- **Choose one on the Learn page** (link when no subject is set) goes to `/learn`.
- **Add N tasks** (in Generate Tasks, after selecting tasks; the label counts the selection) moves the chosen tasks to My Tasks. A success message "Added to your list" follows.
- **Discard these generated tasks** clears the batch without saving.
- **Copy** and **Download** (Task Guide result, shared result tools) produce text; nothing is sent.

## Open questions

- The Task Guide description says its tasks can be added to My Tasks. No add control was found in the Task Guide files read; confirm with the owner whether one is missing or lives elsewhere.
- The Task Guide's copy and download formats were not read in full.
- Phone and keyboard behaviour were read from the source only.

## Index

- [architecture.md](architecture.md): the parts, the server and browser split, and the request paths.
- [flow.md](flow.md): the hub, the generator, the Task Guide, their states, and their actions.
- [design.md](design.md): layout on desktop and phone, patterns, colour roles, and rules.
- [data.md](data.md): the saved task record, the drafts, and the fields.
- [requirements.md](requirements.md): numbered requirements with status and acceptance checks.
- Architecture of the whole webui: [../../../webui/architecture.md](../../../webui/architecture.md).
- Related: [Study Plan](../study-plan/README.md), for the roadmap that tasks can move toward.
