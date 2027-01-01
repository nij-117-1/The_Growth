# Body and recovery: flow

## Pages and order

1. **Open the page** at `/path/recovery`. Source: `webui/src/app/(authenticated)/path/recovery/page.tsx`, rendering `webui/src/features/path/recovery/components/RecoveryApp.tsx`.
   - While loading: the skeleton shows.
2. **Read today's guide** at the top (from the saved entry for today, or from the preview while typing).
3. **Log a day** (left, below the guide): choose the day (defaults to today), then answer the questions. Optional training and note are in a collapsed section. Press **Save today** or **Save this day**.
4. **Check the last seven days and the weekly load** (right column).
5. **Review your entries** (bottom): edit an entry (which loads it into the form), delete one with two taps, show older entries, download a spreadsheet file, or delete all entries with two taps.

## Page spec: body-and-recovery

### Identity

- **Route:** `/path/recovery`
- **Source:** `webui/src/app/(authenticated)/path/recovery/page.tsx` (server page) and `webui/src/features/path/recovery/components/RecoveryApp.tsx` (client component).
- **Route group:** `(authenticated)`, not in the URL.
- **Page title:** "Body and recovery | My Path" (metadata). Heading on screen: "Body and recovery".

### Purpose

Help the person notice how their body is doing, see a simple guide for today's effort, and keep a record they can review and export.

### Layout regions

1. Heading, one-line intro, and the link to the Body page.
2. Today's guide (full width).
3. Left column (wider): the log form, with the save message below it.
4. Right column: "Your last 7 days" and "Weekly load".
5. Full width: "Your entries".

### On-screen text

**Heading and intro**

- Heading: "Body and recovery"
- Intro: "Note how you slept and feel, and see how hard to make today."
- Link: "Sleep times, timers and water are on the Body page"

**Today's guide (one of four)**

- "No advice yet": "Log your sleep, energy, soreness or stress for today and you will see it here."
- "A normal day": "Nothing you logged says to hold back. Do what you planned."
- "Go easy today": "Keep it lighter or shorter than usual, and leave the hardest work for another day."
- "Rest if you can": "Choose rest or something very gentle. If you have to work, take breaks and ask for help where you can."
- When there is no entry for today: "For example, 7.5 hours of sleep and energy 4 out of 5 gives "A normal day". Nothing is saved until you tap Save."
- Preview label (only while typing): "Preview from your answers. Not saved yet."
- Reasons (when the guide is not "No advice yet" and there are reasons): "Because {reasons}." The reasons are: "you noted pain", "you slept under 6 hours", "you are very sore", "your energy is low", "your stress is high".
- Link (when today's stress is 4 or 5): "Feeling stressed? Take a few minutes"
- Sleep note (when the last seven days average under 7 hours over at least three nights): "Your sleep has averaged under 7 hours this week. Adults usually need 7 or more, teenagers 8 to 10." with the link "Work on sleep".
- Care prompts (when they apply):
  - "You noted pain this week. Stop what hurts and have it checked by a qualified health professional."
  - "Your energy has been low on several days lately. Tiredness that lasts is worth talking over with a qualified health professional."
  - "If something is severe or sudden, get medical help now."
- Footer: "A simple guide from your own answers. It is not a medical check."

**Log form**

- Heading: "Log today" (or "Log {short day name}" for another day)
- Help line: "About 20 seconds. Skip anything you like."
- Day label: "Day"
- Line (when the day already has an entry): "You already logged this day. Saving replaces that entry."
- "Hours of sleep" (placeholder "e.g. 7.5")
- "Energy": scale 1 = "empty", 5 = "full"
- "Soreness or stiffness": scale 1 = "none", 5 = "very sore"
- "Stress": scale 1 = "calm", 5 = "very high"
- "Any pain?": choices "No", "Yes"
- Disclosure: "Training, effort and note (optional)", with "Show" or "Hide"
  - "Minutes of training, practice or work shift" (placeholder "e.g. 60")
  - "How hard did it feel?": scale 1 = "very light", 10 = "hardest"
  - "Note (optional)" (placeholder "e.g. Night shift, or left knee felt stiff")
- Clear button on each scale (screen-reader label "Clear {legend}"): "Clear"
- Button: "Save today" or "Save this day"; "Saving..." while saving.

**Save messages (below the form)**

- "Saved." (no advice level) or "Saved. {guide title}. {guide text}" for today.
- "Saved {day}." for another day.
- Link (today only): "Open Today"
- Errors: "Fill in at least one thing first.", "You cannot log a day that has not happened yet.", "That day is more than two years ago.", "That could not be saved. Please try again.", "Could not reach the server. Your answers are still here, so try again."

**"Your last 7 days" card**

- Heading: "Your last 7 days"
- Each day: "Today" or the short day name; "Pain noted" (when pain), or "Not logged".
- Detail line for a logged day: "Sleep {h} h · Energy {x} · Soreness {x} · Stress {x} · Load {x}" (a dash for missing values).

**"Weekly load" card**

- Heading: "Weekly load"
- Help line: "Minutes × how hard it felt. Compare it with your own weeks, not with anyone else."
- Empty text: "Add minutes and effort to a day (for example 60 minutes at 5 = 300) to see your load."
- Rows: "Last 7 days", "Week before", "2 weeks before", "3 weeks before", each with its total.
- Jump note (when the last seven days are well above the usual): "The last 7 days are well above your recent weeks. Building up more slowly, with an easier day or two, is usually kinder to your body."

**"Your entries" section**

- Heading: "Your entries"
- Privacy text: "This is health information. It is saved on this app's server under your account, for up to 2 years, and is not sent to any AI. People who run the server may be able to access its files. Other My Path pages, such as Today, can use it to suggest how hard your day should be."
- Empty state title: "No entries yet"; text: "Your first one appears here after you save it. For example: sleep 7.5 hours, energy 4 out of 5, soreness 2, stress 2. That is a normal day. This is only an example and is not saved."
- Each entry: the full date; a summary line such as "Sleep 7.5 h · Energy 4/5 · Soreness 2/5 · Stress 2/5 · 60 min · Effort 5/10 · Load 300 · Pain" (only the values that exist), or "Note only"; the note.
- Buttons per entry: "Edit" (labelled "Edit entry for {date}"); "Delete" (armed: "Tap again to delete {date}"). The armed state cancels itself after 5 seconds.
- "Show older entries ({n} more)" (pages of 14, then 28).
- "Download (spreadsheet file)" (file name "body-log-{today}.csv").
- "Delete all entries" (armed: "Tap again to delete all {n} body log entries").
- Messages: "Deleted the entry for {date}.", "All body log entries were deleted."

**Source of these strings:** `RecoveryApp.tsx`, `LogForm.tsx`, `Overview.tsx`, `History.tsx`, `lib/recovery.ts`, and `actions.ts`. The loading text is in `loading.tsx` ("Loading your body log", screen-reader only). The signed-in area's error screen is used for failed reads.

### States

- **Empty (no entries):** the guide shows "No advice yet" and the example line; the history shows "No entries yet" and the example. The weekly load shows its help text.
- **Loading:** the skeleton, with the screen-reader line "Loading your body log".
- **Error:** a save error appears under the form as an alert and the answers stay in the form. A failed read shows the signed-in area's error screen.
- **Success:** the save message with the guide (for today) and the link "Open Today"; the form reloads from the saved entry.

### Actions

- **Save today / Save this day:** saves the day's entry, replacing any earlier entry for that day. No confirm. Disabled while saving.
- **Change the day:** the day picker refuses days after today. Changing the day clears the preview.
- **Clear (on a scale):** removes the answer for that scale.
- **Edit (on an entry):** loads the entry into the form and moves focus there.
- **Delete (two taps, 5-second limit):** removes the entry for that day.
- **Show older entries:** shows 14 more entries.
- **Download (spreadsheet file):** downloads the entries as a CSV file.
- **Delete all entries (two taps):** removes every entry.
- **Open Today:** goes to `/path`.
- **Sleep times, timers and water are on the Body page:** goes to `/personal/body`.

### Data on this page

See `data.md`.
