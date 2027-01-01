# Counter & Countdown: architecture

## Parts

- **Route page** `webui/src/app/(authenticated)/tasks/counters/page.tsx` (server): checks the session, reads the data file, normalises it, and passes it to the client page.
- **Client page** `webui/src/features/tools/counters/components/CounterCountdownPage.tsx`: holds the tabs and the "Timers" state. Its header uses the shared `PageHeader`.
- **Counter tab** `CounterTool.tsx`: the add form, quick starts, and the grid of counter cards.
- **Counter card** `CounterCard.tsx`: one counter, its progress bar, +1, −1, reset, edit and delete.
- **Edit dialog** `CounterEditDialog.tsx`: changes a counter's name or target.
- **Countdown tab** `CountdownTool.tsx`: the add form (name, hours, minutes, seconds), quick starts, and the grid of countdown cards.
- **Countdown card** `CountdownCard.tsx`: one countdown with its clock, start/pause/resume and reset.
- **Live strip** `LiveTimersStrip.tsx`: running, paused and finished countdowns above the Counter tab.
- **Store hook** `hooks/useCounterStore.ts`: keeps the whole document in state and saves it after every change.
- **Clock hook** `hooks/useCountdownClock.ts`: ticks every 250 ms while any timer runs, and marks timers that have ended.
- **Server action** `actions.ts` (`saveCounterDataAction`): validates the owner, normalises the submitted document, and writes it.
- **Pure rules** `lib/counters.ts` (normalise, parse target, progress), `lib/periods.ts` (period keys, streaks, settling), `lib/timer.ts` (timer states, clock format, duration from parts), `lib/live.ts`, `lib/quick-starts.ts`, `lib/ids.ts`, `lib/beep.ts`.

## Server and browser split

- The **server** reads and writes the data file and checks the session. It never computes the count or the timer for display.
- The **browser** does the ticking, the period roll-over, the streak maths and the alarm. The page passes `initialData` from the server, so the first paint shows saved data.
- The page shows a loading state until it has mounted, because counts and streaks depend on the person's calendar.
- Why it matters: the server does not check the clock, so a person can see a countdown end on their own device even if the server is offline. Saves do need the server.

## Request path

```
Open /tasks/counters
  → server page: validateIdentity → readUserData(tools-counters)
  → normalizeCounterData → client page (initialData)
  → useCounterStore: settleCounters(now) → state

Tap +1 (or add, reset, edit, delete, start, pause)
  → store change → state updated at once
  → queue: saveCounterDataAction(latest data)
  → validateIdentity → normalizeCounterData → writeUserData
  → result ok: nothing more / error: toast "Could not save counters…"
```

Saves run one after another. Each save sends the latest data, so an older save cannot overwrite a newer one.

## Connections to other apps

- **Reminders** (`webui/src/features/tools/reminders/`): `getAlertSourcesAction` reads the counters file and keeps only countdowns that have an end time. The reminder scheduler then shows "Time is up: {name}" and a browser notification. See [Reminders](../reminders/README.md).
- **Agent builder, habits agent** (`webui/src/features/agent-builder/prebuilt/agents/productivity/habits.ts`): imports the same namespace constant and reads and writes the same file. See [agents](../../agents/README.md).
- **Navigation** links to `/tasks/counters` from the Personal map (`features/navigation/lib/app-categories.ts`).

## AI and external calls

- No AI model is called. No personal data leaves the server except what the browser shows.
- The browser may request notification permission (`requestNotifyPermission`) when a countdown starts. This is a browser prompt, not a data transfer.
- The name field uses the shared `VoiceInput` component (`webui/src/features/voice/`). What it sends and where is not traced in this doc.
- eu-compliance-review: not required for AI. Personal data here is the person's own counts and timers. Retention is covered in [data.md](data.md).
