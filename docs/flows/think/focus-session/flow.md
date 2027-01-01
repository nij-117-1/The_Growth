# Focus session: flow

## Steps

1. The learner opens `/think/focus-session`. The page shows "← Think", the heading "Focus session", the line "One task, one stretch of time.", and the note "Shared across all your skills on purpose. Focus time is not tied to one subject."
2. The seven-day panel "Last 7 days" shows one bar per day. With no sessions, it says "No sessions yet this week. Your first one shows up here."
3. With no running session, the timer shows the start form: the task field, "Start again with the same task" chips (recent tasks), "How long?" (10, 15, 25, or 45 minutes; the default is 25), the note "First put your phone out of reach and close what you do not need.", and "Start".
   - Branch: "Start" is disabled until a task is typed.
4. "Start" begins the countdown. The timer shows the time left (role timer, "Time left"). The learner can press "I got distracted (n)" each time they notice a distraction.
   - Branch: when the time is up the status says "Time is up. Finish when you are ready." The display stops at 0:00 and the learner is not stopped; they press "Finish" when ready.
   - Branch: "Discard this session" (two taps: "Tap again to discard this session") clears the running session and saves nothing.
5. "Finish" stops the timer and opens the finish form: "How did it go?" with "Hard going", "Okay" (selected by default), and "Went well". The minutes are the time spent, taken from the clock when Finish is pressed, rounded, and at least 1; the finish form has no minutes field.
6. "Save session" (pending "Saving…") saves the session. On success the status says "Saved. Take a short break." and the timer returns to the start form.
   - Branch: on failure the message "Could not save. Your session is kept, so try again." shows, and the run stays for another try.
7. The "Recent sessions" list shows the latest ten saved sessions, newest first. Each entry has the task, the date, the minutes, the distraction count, and how it went. Each has a "Delete" button (two taps: "Tap again to delete this session").
   - Branch: with no sessions, the list says "Your saved sessions will be listed here, newest first." and shows an example entry ("Read chapter 3", "Example only · 25 min · 2 distractions · Went well").

## Page specs

### Page: Focus session (the only page)

**Identity**
- Route: `/think/focus-session`
- Route file: `webui/src/app/(authenticated)/think/focus-session/page.tsx` (async server component, `force-dynamic`)
- Timer: `webui/src/features/gym/focus/components/FocusTimer.tsx` (client component)
- Route group `(authenticated)` is not in the URL.

**Purpose**
- Let the learner run one timed task with distraction counts, save it, and see the recent week.

**Layout regions** (desktop, in order)
1. Back link "← Think".
2. Header: "Focus session" and the line "One task, one stretch of time.".
3. Note: "Shared across all your skills on purpose. Focus time is not tied to one subject."
4. Week panel "Last 7 days" across the full width.
5. Two columns from the large breakpoint: the timer (left, wider) and "Recent sessions" (right).

**On-screen text**

Header and week (`page.tsx`, `FocusWeek.tsx`)
- Back: "← Think"
- Heading: "Focus session"
- Line: "One task, one stretch of time."
- Note: "Shared across all your skills on purpose. Focus time is not tied to one subject."
- Week heading: "Last 7 days"; empty: "No sessions yet this week. Your first one shows up here."; list label "Minutes per day"

Timer (`FocusTimer.tsx`)
- Region label: "Focus session"
- Start heading area: "Start again with the same task" and "Or type something new below."
- Task placeholder: "For example: read chapter 3"
- Legend: "How long?" (options "10 min", "15 min", "25 min", "45 min")
- Note: "First put your phone out of reach and close what you do not need."
- Submit: "Start"
- Chip labels: "Start again: {task}, {n} min" (aria label)
- Timer: role timer, aria label "Time left"
- Status: "Time is up. Finish when you are ready."
- Button: "I got distracted ({n})"
- Note: "Noticing and coming back is the practice."
- Button: "Finish"
- Finish legend: "How did it go?" with "Hard going", "Okay" (default), "Went well"
- Button: "Save session" (pending "Saving…")
- Saved status: "Saved. Take a short break."
- Error: "Could not save. Your session is kept, so try again."
- Discard button: "Discard this session"; armed "Tap again to discard this session"

Recent sessions (`page.tsx`)
- Heading: "Recent sessions"
- Empty: "Your saved sessions will be listed here, newest first."
- Example: "Read chapter 3", "Example only · 25 min · 2 distractions · Went well"
- Entry line: "{date} · {minutes} min · {distractions} distractions · {how it went}"
- Delete button: "Delete" (confirm: "Tap again to delete this session")

How it went labels (`lib/focus.ts`): "Hard going", "Okay", "Went well"

**States**
- Empty (no sessions): the week empty text and the list example.
- Loading: "Saving…" on the save button. The timer shows "…" until the clock is ready.
- Error: "Could not save. Your session is kept, so try again." in a box with role alert under the finish form. The running session is kept.
- Success: "Saved. Take a short break." (role status), the new session at the top of the recent list, and the week chart updated after the page reloads its data.

**Actions**
- "Start": starts a timer. Nothing is saved yet.
- "I got distracted": adds one to the count. Can be repeated.
- "Finish": stops the timer and opens the finish form. Can be undone only by discarding.
- "Save session": saves the run. Saving the same run twice is ignored (the id must be new).
- "Discard this session": second tap; deletes the running session only. Nothing is saved.
- "Delete" (recent session): second tap; removes the saved session and its activity entry.
- Chip "Start again: {task}": starts a new timer with that task and planned time.

**Data on this page**
- See `data.md`.
