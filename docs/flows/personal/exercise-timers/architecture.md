# Exercise timers: architecture

## Parts

- **Page** (`webui/src/app/(authenticated)/personal/body/timer/page.tsx`): a server page. It checks the session, reads the optional `preset` query value, and passes it to the screen. Sets the title "Exercise Timers | Body".
- **Screen** (`webui/src/features/body/components/IntervalTimer.tsx`): the client component. It holds the chosen routine, the timer state, the sound switch, and the save step. It uses the shared wake-lock hook.
- **Routines** (`webui/src/features/body/lib/presets.ts`): the six ready-made routines, each with a timer configuration (rounds, work seconds, rest seconds), the list of moves, and a safety note. The stretch routines are built by a helper that makes hold-style routines.
- **Routine view rules** (`webui/src/features/body/lib/timer-view.ts`): which move belongs to a round, the state of each round dot, and the one-line routine summary.
- **Timer engine** (`webui/src/features/practice/practice-log/lib/timer.ts`): the shared timer maths. It creates, starts, pauses, resets, and settles a timer, and works out the current phase and time left. It is a module shared with the practice log. Its functions include `createTimer`, `startTimer`, `pauseTimer`, `resetTimer`, `settleTimer`, `viewTimer`, `displaySeconds`, and `minutesForLog`.
- **Wake-lock hook** (`webui/src/features/body/hooks/use-keep-awake.ts`): asks the browser to keep the screen on while the timer runs. It does nothing when the browser has no wake-lock support.
- **Server action** (`webui/src/features/body/actions.ts`): `addMoveAction`. It checks the session, validates the movement, rejects dates after tomorrow, and writes the movement and the day's training minutes.
- **Body store** (`webui/src/features/body/lib/store.ts`): adds the training minutes to the recovery log for the chosen day.
- **Day helper** (`webui/src/features/tools/food-diary/lib/days.ts`): gives the browser's local date, which the screen sends with the save.
- **Shared layout:** the Body folder's layout, loading text, and error screen (`personal/body/layout.tsx`, `loading.tsx`, `error.tsx`), as for the Sleep page.

## Server and browser split

- **Browser:** the routine choice, the timer clock, the phases, the rounds, the tones (made by the browser's audio system, not from a sound file), the wake lock, and the local date.
- **Server:** only when the person saves. It checks the minutes and the kind, writes the movement into the Body record, adds the minutes to the recovery log, and writes an activity entry.
- **Why it matters:** the timer keeps working with no connection. The save is the only step that needs the server.

## Request path

```
Page load
  → server: check session → read "preset" from the address → pass to screen
Start
  → browser: create timer from routine → start → clock ticks each quarter second
  → browser: each phase change → tone (high for work, low for rest)
  → browser: wake lock requested while running
Save minutes
  → browser: server action addMoveAction(date, kind, minutes)
  → server: check session → check the movement → reject if date is after tomorrow
  → server: add movement to the Body record → add minutes to the recovery log for that day
  → server: activity entry "Movement session" with the minutes
  → browser: shows "Added to your movement and today's body log."
```

## Connections to other apps

- **Body basics** (Body home) links here from its "Timers" button and from its next-action cards.
- **Body and recovery** receives the training minutes for the chosen day (the recovery log).
- **Activity log** receives a "Movement session" entry with the minutes.
- **Sleep** shares the Body record and the same shell, but no data with the timer.

## AI and external calls

- **No AI model is called.** The Body actions file states that nothing is sent to an AI.
- **No external service** is called.
- **Tones** are made in the browser. No sound file is fetched.
- **Safety text** on each routine ("Stop for chest pain, faintness or sharp pain.") is shown on the screen. No check is run on the person's answers.
- **On failure:** a failed save shows the server's message or "Could not reach the server. Please try again."; the minutes stay on screen. The timer itself needs no connection. Nothing comes back from a model.
- **eu-compliance-review applies** where the movement and training minutes are stored as health-related data. Review retention and the wording on the screen.

See also the project architecture in [../../../webui/architecture.md](../../../webui/architecture.md).
