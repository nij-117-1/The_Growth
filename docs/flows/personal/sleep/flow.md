# Sleep: flow

## Pages and order

1. **Open the page** at `/personal/body/sleep`. Source: `webui/src/app/(authenticated)/personal/body/sleep/page.tsx`, rendering `webui/src/features/body/components/SleepCoach.tsx`.
   - While loading, the Body folder's loading text shows ("Loading your Body page…"). This folder has no loading file of its own.
   - If the stored Body data cannot be read, the Body folder's error screen shows instead.
2. **Log a night** (top left card): choose "Morning of", "Went to bed", and "Woke up". Optionally choose a feel score. The hours preview updates as the times change. Press **Save night**.
   - A night already logged for the chosen date is loaded into the form, and the card says saving replaces it.
3. **Last 4 weeks** (left, below the log): the 28 bars, the four weekly rows, a warning when this week's average is under the goal, and a closed list "Your nights" with two-tap delete.
4. **Bedtime** (right, top): set an optional target bedtime and save it. When a bedtime is set, the calendar reminder button appears.
5. **Tonight's wind-down** (right, middle): tick the five steps. The count updates. The line under the heading gives the start time.
6. **This week's experiment** (right, bottom): start one of four experiments, mark tonight as done, or end it.

## Page spec: sleep

### Identity

- **Route:** `/personal/body/sleep`
- **Source:** `webui/src/app/(authenticated)/personal/body/sleep/page.tsx` (server page) and `webui/src/features/body/components/SleepCoach.tsx` (client component).
- **Route groups and folders:** `(authenticated)`, `personal`, `body`. None are in the URL.
- **Page title:** "Sleep | Body" (the page's metadata).

### Purpose

Help the person log how they slept, see whether the average is meeting the goal, and try one change at a time.

### Layout regions

1. Header: title, goal line, and "Back to Body".
2. Error line (only when something failed).
3. Left column: "Log a night" card; "Last 4 weeks" card.
4. Right column: "Bedtime" card; "Tonight's wind-down" card; "This week's experiment" card.

### On-screen text

**Header**

- Title: "Sleep"
- Goal line (adults): "Adults need 7 or more hours a night (CDC)." Teenagers: "Teenagers need about 8 to 10 hours a night (CDC)." Then: "Regular times help most."
- Button: "Back to Body"

**"Log a night" card**

- Heading: "Log a night"
- Help line: "“Morning of” is the day you woke up. The times start from your usual pattern."
- Field labels: "Morning of" (date), "Went to bed" (time), "Woke up" (time)
- Existing night notice (only when a night exists for the date): "A night is already logged for {date} ({n} hours). Saving replaces it."
- Feel legend: "How did it feel?" with "Optional. Leave all unselected to skip."
- Feel choices, in order: "Very poor", "Poor", "Fair", "Good", "Very good"
- Hours line: "Bed and wake times are the same." when the hours are zero; otherwise "{n} hours." followed by the goal wording:
  - "Meets your {goal}-hour goal."
  - "{gap} hours under your {goal}-hour goal."
- Button: "Save night", or "Saving..." while saving.
- Success notice: "Saved: {n} hours." followed by "This week: {avg} h on {n} night(s)." and the link "Plan tonight's wind-down".

**"Last 4 weeks" card**

- Heading: "Last 4 weeks"
- Bars label (screen reader): "Hours slept each morning, last 28 days"
- Bar legend: "{goal} hours or more", "Under your goal", "No night logged"
- Empty text: "Nothing logged yet. Example: in bed at 23:00 and up at 06:30 is 7.5 hours, and that night appears as a bar."
- Weekly rows: "3 weeks ago", "2 weeks ago", "Last week", "This week". Each shows "{avg} h on {n} nights" (or "No nights"), and "bedtimes {spread} min apart" when there are two or more nights.
- Warning (only when this week's average is under the goal): "This week is under {goal} hours on average. Try an earlier wind-down. If poor sleep goes on for weeks and affects your days, talk to a doctor."
- Disclosure summary: "Your nights". Each row: "{date}: {bed} to {wake}, {hours} h", with a two-tap delete labelled "Delete", armed as "Tap again to delete {date}".

**"Bedtime" card**

- Heading: "Bedtime"
- Field label: "Target bedtime (optional)"
- Button: "Save bedtime"
- Notice: "Target bedtime saved: {time}." or "Target bedtime removed."
- Reminder button (only when a bedtime is set): "Calendar reminder at {time}"

**"Tonight's wind-down" card**

- Heading: "Tonight's wind-down"
- Count: "{n} of 5 done"
- Line: "Start about 30 minutes before {bedtime}." or, with no bedtime, "Set a target bedtime above to get a reminder time."
- Checklist (screen reader heading "Tonight's checklist"), in order:
  1. "Screens away"
  2. "Lights low"
  3. "Room cool, dark and quiet"
  4. "Tomorrow's things ready"
  5. "Something calm: read, stretch or breathe"

**"This week's experiment" card**

- Heading: "This week's experiment"
- When none is running: "Try one change for 5 nights and see what happens." Then four buttons:
  - "No phone in bed"
  - "Get up at the same time"
  - "No caffeine after lunch"
  - "30 quiet minutes before bed"
- When one is running: the label of the experiment; "{n} of 5 nights, since {date}."; button "I did it tonight" or "Undo tonight"; comparison line "Average before: {x} h. Since: {y} h. A pattern, not proof." (only when both averages exist); two-tap button "End experiment", armed as "Tap again to end it".

**Source of these strings:** `SleepCoach.tsx`; `SleepStrip.tsx` for the bars; `TwoTap.tsx` for the two-tap behaviour; `body/layout.tsx`'s loading text and `body/error.tsx` (error screen: "Your Body data could not be loaded. Nothing was lost or changed." with "Try again").

**Messages from the server**

- "Pick a real date."
- "Enter a time such as 22:30."
- "You cannot log a day that has not happened yet."
- "That could not be saved. Please try again."
- "Pick a step from the list." (wind-down)
- "Pick an experiment from the list." (experiment)
- "Could not reach the server. Your entry is still here." (when a request fails in the browser)

### States

- **Empty (no nights):** the trend card shows the example sentence. The bars show no nights. The form is filled with usual times if there are any, or defaults of 22:30 and 06:30.
- **Loading:** "Loading your Body page…" (from the Body folder). The form keeps what the person typed.
- **Error:** an alert line above the grid. The form is kept. A failed wind-down tick is undone on screen and the error shown.
- **Success:** the notice under the log form shows the saved hours and the week's average, with a link to the wind-down. The bedtime notice appears under the bedtime form.

### Actions

- **Save night:** saves the night for the chosen date; replaces a night on the same date. No confirm, but the note warns that it replaces.
- **Delete night (two taps):** removes the night and the copied hours from the recovery log.
- **Save bedtime:** saves the target bedtime or clears it (when left blank). No confirm.
- **Calendar reminder:** downloads a calendar file. No server call.
- **Wind-down checkbox:** ticks or unticks one step for today. Shown at once; restored if the save fails.
- **Start an experiment:** starts one of four experiments from today.
- **I did it tonight / Undo tonight:** marks or unmarks tonight's completion.
- **End experiment (two taps):** ends the experiment, keeping nothing of its count.
- **Back to Body:** goes to `/personal/body`.

### Data on this page

See `data.md`.
