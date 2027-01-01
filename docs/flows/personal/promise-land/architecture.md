# Promise Land: architecture

## Parts

- **Route page** `webui/src/app/(authenticated)/tasks/promise-land/page.tsx` (server, always dynamic): checks the session, reads the list, sorts it, reads the date key for today, and reads the active My Path as a link.
- **Client page** `webui/src/features/promise-land/components/PromiseLandPage.tsx`: holds the list and all the state (errors, draw, announcements, editing).
- **Progress strip** `ProgressStrip.tsx`: three counts above the list.
- **Draw card** `DrawHat.tsx`: "Draw one" or "Draw again", the drawn item, and its buttons.
- **Add form** `PromiseForm.tsx`: text, type, optional due date, and example starters when the list is empty.
- **Type picker** `KindPicker.tsx`: two radio buttons, "Goal" and "Promise".
- **From My Path** `PathGoals.tsx`: a collapsed panel with the path goal and open checkpoints.
- **List** `PromiseList.tsx`: open rows, a "Done" section, the type filter, and the empty example. Each row is `PromiseRow` inside the same file.
- **Edit form** `PromiseEditForm.tsx`: an inline form that replaces one row while editing.
- **Make a task dialog** `NextStepDialog.tsx`: turns an item into a task for today.
- **Pure rules** `lib/promises.ts` (create, normalise, sort, edit, due summary, toggle, draw weight and draw), `lib/progress.ts` (progress strip counts).
- **Dashboard reader** `lib/dashboard-data.ts`: reads the list for the summary screens.
- **Server actions** `actions.ts`: list, add, update, toggle, delete.
- **Shared piece used on the Tasks page**: `components/TodayPromises.tsx` and `DueStrip.tsx`.

## Server and browser split

- The **server** validates input with zod, takes the owner from the session, and writes the list. Each change returns the full list, and the browser replaces its copy.
- The **browser** keeps the list in state, runs the draw, and decides what is due today. The server gives `today` as a prop so server and browser agree on the date.
- Why it matters: the draw is random in the browser and is not saved. If the page reloads, the draw is lost; the list is not.

## Request path

```
Add an item
  → PromiseForm → PromiseLandPage.handleAdd
  → addPromise (server action) → zod check (text 1–300 characters, type goal or promise, date YYYY-MM-DD or none)
  → validateIdentity → updateUserData(promise-land) → new item first
  → full list returned → state replaced → announcement "Added “…”."

Mark done
  → togglePromise → toggleComplete → full list → toast with Undo (8 s)
```

## Connections to other apps

- **Tasks app**: "Make a task" calls `createTask` and `addTask` on the tasks store (`features/tools/tasks/`). It creates a task due today with priority 4 and a note "Next step for this goal: …" (or "promise"). Its data is in `tasks.json`.
- **Tasks page**: `TodayPromises` on `/tasks` (Today view) lists due items and can mark them done.
- **My Path**: `loadPathOffer` (`features/growth/lib/path-data.ts`) reads the active path through `readPaths` and gives a link with the goal and open checkpoints. See [Path map](../path-map/README.md).
- **Summary screens**: `loadDashboardPromises` (`lib/dashboard-data.ts`) feeds the Overview dashboard, Today and Growth.

## AI and external calls

- No AI model is called.
- No external service is called.
- eu-compliance-review does not apply to model calls here. Personal data is the person's own goals and promises, kept in their file. See [data.md](data.md).
