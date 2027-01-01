# Counter & Countdown: flow

## Steps

1. **Open the page** at `/tasks/counters`. Server: signed-in check, read the counters file, normalise it. Client: the page shows the loading line "Loading your counters and timers" until it has mounted, then the **Counter** tab opens, or the **Countdown** tab if any timer is running.
2. **Counter tab**: add a counter, tap a quick start, or tap +1, −1, reset, edit or delete on a card.
3. **Countdown tab**: add a countdown, tap a quick start, or start, pause, resume, reset or delete a countdown.
4. **Timers strip** (above the Counter tab): pause, resume or restart a live timer without leaving the Counter tab.
5. **Time is up**: the reminder scheduler shows the toast and the browser notification while the app is open.

### Branches

- Form empty, or no counters yet: the form is open and the empty note is shown with quick starts.
- Limit reached (50 counters or 50 countdowns): "New counter" or "New countdown" is disabled and shows "Limit of 50 reached".
- Save fails: a toast shows the message from the server.
- Validation fails: an inline alert is shown under the form and focus moves to the field.

## Page: Counter & Countdown

### Identity

- Route: `/tasks/counters`
- Source: `webui/src/app/(authenticated)/tasks/counters/page.tsx` (server component); client page `webui/src/features/tools/counters/components/CounterCountdownPage.tsx`.
- Route group `(authenticated)` is not in the URL.

### Purpose

Let the person count toward a target, or time a block of work, and keep the counts and timers across reloads.

### Layout regions

1. Page header (shared `PageHeader`: icon, title, description).
2. Tab list: "Counter" and "Countdown".
3. Timers strip (Counter tab only, when a timer is live).
4. Toolbar: quick starts on the left, the add button on the right.
5. Add form (when open).
6. Grid of cards, or the empty note.
7. Footnote (Countdown tab only).

### On-screen text

Header (from `CounterCountdownPage.tsx`):

- Title: "Counter & Countdown"
- Description: "Tap to count toward a target and keep a streak, or time a block of work with a countdown."
- Loading: "Loading your counters and timers"

Tabs (from `CounterCountdownPage.tsx`):

- "Counter"
- "Countdown", with " (N running)" appended when N timers run.

Counter tab (`CounterTool.tsx`):

- Quick add label: "Quick add:"
- Add button: "New counter", or "Cancel" when the form is open, or "Limit of 50 reached".
- Form labels: "What are you counting?" (placeholder "e.g. Glasses of water"), "Target" (placeholder "e.g. 8"), "Starts over" with options "Never", "Daily", "Weekly", "Monthly". Submit: "Add counter".
- Errors: "Give the counter a name." and "Target must be a whole number from 1 to 100000."
- Empty note: "No counters yet. Add your own above, or start with one of these."
- Toast: "Added {name}" and "Reset {name} to 0" with action "Undo".

Counter card (`CounterCard.tsx`):

- Period line: "{Period} target · resets each {day|week|month}"
- Count line: "of {target}" plus " today", " this week" or " this month" for period counters.
- Status: "Goal reached" (with the period text) or "{n} to go".
- Streak: "{n} day(s) in a row", "Reach the target {today|this week|this month} to start a streak", "· best {n}".
- Buttons (by `aria-label`): "Reset {name}", "Subtract 1 from {name}", "Add 1 to {name}", "Edit {name}", "Delete {name}".
- Delete dialog: title "Delete {name}?", text "Its count will be removed.", buttons "Cancel" and "Delete".

Counter edit dialog (`CounterEditDialog.tsx`):

- Title: "Edit counter". Text: "Your count and streak are kept."
- Labels: "Counter name", "Target". Submit: "Save changes".
- Toast: "Counter updated".

Countdown tab (`CountdownTool.tsx`):

- Quick start label: "Quick start:"
- Add button: "New countdown", "Cancel", or "Limit of 50 reached".
- Form labels: "Countdown name" (placeholder "e.g. Read"), "Hours", "Minutes", "Seconds" (placeholder "0"). Submit: "Add countdown".
- Errors: "Give the countdown a name." and "Enter a time from 1 second to 99 hours. Minutes and seconds must be 0 to 59."
- Empty note: "No countdowns yet. Add your own above, or start with one of these."
- Footnote: "A countdown rings on any page while this app is open in a tab (a background tab can be late). With every tab closed it keeps time, and tells you when you next open the app within 12 hours."

Countdown card (`CountdownCard.tsx`):

- Status: "Ready", "Running", "Paused", "Time is up".
- Buttons: "Start", "Pause", "Resume", "Reset", "Restart" (when done). Delete dialog: "Delete {name}?" with "Its timer will be removed."

Timers strip (`LiveTimersStrip.tsx`):

- Heading: "Timers". Link: "Open countdowns".
- Buttons: "Pause", "Resume", "Restart".

Quick starts (`lib/quick-starts.ts`):

- Counters: "8 glasses of water a day" (daily, target 8), "3 workouts a week" (weekly, target 3), "100 push-ups in total" (no period, target 100).
- Countdowns: "Focus, 25 min", "Break, 5 min", "Tea, 3 min".

Toast from the reminder scheduler (`webui/src/features/tools/reminders/hooks/useReminderScheduler.ts`): "Time is up: {name}".

### States

- **Loading**: the loading line above. Input is not shown until mounted.
- **Empty (counters)**: the note "No counters yet…" with the three counter quick starts as buttons.
- **Empty (countdowns)**: the note "No countdowns yet…" with the three countdown quick starts.
- **Error (save)**: a toast "Could not save counters. Try again." (server result) or "Could not save counters. Check your connection and try again." (network). The change stays on screen.
- **Error (form)**: an inline alert with `role="alert"`; the field is focused.
- **Success**: the card updates at once. Toasts confirm adds and edits.

### Actions

- **Add counter**: creates the counter. No confirm.
- **+1 / −1**: changes the count by one; the count never goes below 0. No confirm.
- **Reset** (counter): sets the count to 0. Undo toast for 8 seconds restores the old count.
- **Edit**: changes name and target; count and streak are kept. Save keeps the edit.
- **Delete counter**: confirm dialog names the counter. Removes the counter and its count.
- **Start / Pause / Resume**: starts, pauses or resumes a countdown. Start asks the browser for notification permission (`requestNotifyPermission`), which the browser may show as a prompt.
- **Reset** (countdown): returns to the full duration, idle. Not available while idle.
- **Restart** (done): starts the countdown again.
- **Delete countdown**: confirm dialog names the countdown; its timer is removed too.
- **Quick starts**: add the item. A quick start is hidden while an item with the same name exists.

### Data on this page

See [data.md](data.md) for the counter, countdown and timer fields.
