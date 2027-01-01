# Focus session: architecture

## Parts

Pages and routes
- `webui/src/app/(authenticated)/think/focus-session/page.tsx`: async server component with `force-dynamic`. Checks the learner (`validateIdentity()`), reads the learner's focus list, builds the seven-day summary using a clock value read on the server (`asOf`), and renders the page. Sets the page title with `SetPageTitle` (empty title; the heading is in the page).

Components (under `webui/src/features/gym/focus/components/`)
- `FocusTimer.tsx`: the client timer. Holds the start form, the countdown, the distraction count, the finish form (how long, how it went), "Save session", and "Discard this session". Reads the running session from browser storage through `useStoredText("gym.focus.running")`.
- `FocusWeek.tsx`: the seven-day bar chart (server-rendered, given the totals).
- Shared components used: `ConfirmButton` (`webui/src/features/gym/progress/components/ConfirmButton.tsx`) for the delete of a recent session.

Server actions (`webui/src/features/gym/focus/actions.ts`, marked "use server")
- `saveFocusAction`: checks the learner, validates the session (id pattern, task up to 200 characters, minutes 1 to 45, distractions 0 to 999, how it went), adds it to the list if the id is new, writes a practice-log entry, and calls the progress record. Revalidates the page path.
- `deleteFocusAction`: checks the learner, removes the session from the list, and removes its activity-log entry (`gym:focus:{id}`). Revalidates the page path.

Storage (server-only)
- `webui/src/features/gym/focus/lib/store.ts`: `readFocus` and `updateFocus`, using the per-user data store (namespace `gym.focus`). Each update is a locked read-change-write in the user data store.

Pure libraries (under `webui/src/features/gym/focus/lib/`)
- `focus.ts`: the allowed minutes (10, 15, 25, 45), the "how it went" values (hard, okay, good) with their labels, the task length limit (200), the list limit (300), the normaliser for saved sessions, the running-session parser, and the spent-minutes calculation.
- `summary.ts`: the seven-day totals and the list of recent tasks for "Start again" (`weekSummary`, `recentTasks`).
- `*.test.ts`: tests for the pure logic.

Related stores written by the save action (owned by other features)
- `webui/src/features/practice/lib/store.ts` (`logPractice`): a practice-log entry.
- `webui/src/features/progress/lib/store.ts` (`recordSession`): a progress record with an area "focus", the minutes, and a "mind" log entry.
- `webui/src/features/activity-log/lib/store.ts` (`removeActivity`): removes the activity entry when a session is deleted.

Types: the session shape and limits are in `lib/focus.ts`; the action's input is checked with a zod schema in `actions.ts`.

## Server and browser split

- The saved focus list lives on the server, in the learner's data store.
- The running timer lives in the browser (local storage, key `gym.focus.running`). Nothing about a running timer is sent to the server until the learner saves.
- Spent minutes are worked out in the browser from the start time and the clock at the moment of finish. The server does not track the timer.
- The week chart uses the server's clock at page load, so the server and browser markup match (the page comment says so).

## Request paths

Load the page:

```
Browser: GET /think/focus-session
  → page (server): validateIdentity() → readFocus(username) → weekSummary(all, asOf) → recentTasks(all)
  → renders FocusWeek, FocusTimer (recent tasks), and the recent sessions list (latest 10)
```

Start and finish (browser only):

```
Browser: Start → timer counts down (stored in browser as gym.focus.running)
Browser: I got distracted → distraction count goes up (stored in browser)
Browser: Finish → spent minutes worked out in the browser → finish form
```

Save:

```
Browser: Save session
  → saveFocusAction (server)
    → validateIdentity()
    → zod check of the session
    → updateFocus: adds the session if the id is new (locked write to the learner's store)
    → logPractice (practice log, ignores errors)
    → recordSession (progress record, key gym.focus.{id})
    → revalidatePath('/think/focus-session')
  → Browser: clears the running session; shows "Saved. Take a short break."
```

Delete:

```
Browser: Delete (second tap)
  → deleteFocusAction (server)
    → validateIdentity(); remove the session from the list
    → removeActivity (activity-log entry gym:focus:{id})
    → revalidatePath
```

## Connections to other apps

- Mind Gym (`webui/src/app/(authenticated)/gym/page.tsx`) links to this route from the drill "Focus session" (10 minutes).
- The Think hub (`webui/src/app/(authenticated)/think/page.tsx`) links to this route.
- Save writes to the practice log, the progress record, and the activity log (see "Related stores" above).
- The assistant's similarity test maps a phrase about procrastination to this route (`webui/src/features/assistant/lib/similarity.test.ts`). It is a test only.

## AI and external calls

- None. No model is called and no external service is contacted by this app.

## Failure messages

- Save failure: "Could not save. Your session is kept, so try again." (the running session stays in the browser).
- Save or delete failure with an invalid session: the action returns a failure and the page does not change.
- The timer's countdown state is kept in the browser; a reload restores it from the stored running session.
