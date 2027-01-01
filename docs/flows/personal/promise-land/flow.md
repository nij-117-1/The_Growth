# Promise Land: flow

## Steps

1. **Open the page** at `/tasks/promise-land`. Server: signed-in check, read the list, sort it. Client: the page shows the list, progress strip, draw card and add form.
2. **Add** a goal or promise with the form (text, type, optional due date). Or tap an example starter when the list is empty.
3. **Draw** one open item with "Draw one". Then "Draw again", or "Not this one" to leave the current item out of the next draw.
4. **Act on the drawn item**: "Make a task", "Mark done".
5. **Manage the list**: mark done or not done, edit, delete (two taps), filter by type, open the "Done" section.
6. **From My Path** (if an active path exists): add the path goal or a checkpoint as a goal.

### Branches

- No open items: the draw is disabled and the note "No open goals or promises. Add one to draw from it." is shown.
- Only one open item: "Not this one" is hidden.
- Save fails: the form keeps the text and shows the error; the list shows the error above it.
- Item deleted elsewhere: the edit shows "That item no longer exists. Refresh the page."

## Page: Promise Land

### Identity

- Route: `/tasks/promise-land`
- Source: `webui/src/app/(authenticated)/tasks/promise-land/page.tsx` (server); client `webui/src/features/promise-land/components/PromiseLandPage.tsx`.
- Route group `(authenticated)` is not in the URL.

### Purpose

Hold the person's goals and promises, track them, and focus on one at a time.

### Layout regions

1. Header: title and one-line description.
2. Screen-reader announcements (visually hidden).
3. Task-save error notice (only when the task store reports an error).
4. Main column: add form, From My Path panel (when present), list error, progress strip, list.
5. Right column (wide screens only): draw card, sticky.
6. Make-a-task dialog (when open).

### On-screen text

Header (`PromiseLandPage.tsx`):

- Title: "Promise Land"
- Description: "The bigger things your tasks are for. Write them down, then turn one into a step you can do today."

Task-save error (`PromiseLandPage.tsx`): "Your new task could not be saved yet. Check your connection." with button "Try again".

Add form (`PromiseForm.tsx`):

- Label: "Add a goal or promise". Placeholder: "e.g. Run 3 times this week". Button: "Add", or "Saving…".
- Validation: "Write what you are aiming for or promising."
- Character count (from 240 characters): "{n}/300".
- Type picker (`KindPicker.tsx`): legend "Type"; options "Goal" and "Promise"; hints "A goal is something you aim for." and "A promise is something you have committed to yourself."
- Date: "Due (optional)".
- Starters (empty list only): "Or start from:" with "Walk 20 minutes after lunch" and "Call my parents every Sunday".

From My Path (`PathGoals.tsx`):

- Summary: "From My Path" plus ": {stage title}" when the stage has a title.
- Rows: "Your path goal" and "Checkpoint". Already added: "In your list". Otherwise "Add as goal" (or "Adding…").
- Link: "Open My Path".

Draw card (`DrawHat.tsx`):

- Heading: "Draw from the hat". Description (wide screens and up): "Pick one open goal or promise at random and focus on that one."
- Buttons: "Draw one", "Draw again". Then "Make a task", "Mark done", "Not this one".
- Idle text: "{n} open items in the hat. Overdue and due-today items come up more often." ("One open item" when n is 1).
- After "Mark done": "Marked “{text}” done. {n} still in the hat. Draw again when you are ready." ("One" when 1), or "Nothing else is open. Add a new one when you are ready."
- No open items: "No open goals or promises. Add one to draw from it."
- Badges: "Goal" or "Promise".

Progress strip (`ProgressStrip.tsx`): "Open", "Due or overdue" (with "{n} overdue" when any), "Done this week". Shown only when the list is not empty.

List (`PromiseList.tsx`):

- Heading: "Your list". Filter group "Filter by type": "All", "Goals", "Promises".
- Empty list: heading "Nothing here yet"; text "Your goals and promises will be listed here, the most urgent first."; greyed examples "Read two chapters before bed" (goal) and "Send the thank-you note" (promise); note "Examples only. Add your own above."
- Filter with nothing in it: "No {goals|promises} yet. Choose “All” to see everything."
- Nothing open in a filter: "Nothing open here. Add a new one when you are ready."
- "Done ({n})" summary for the collapsed section.
- Row: badge "Goal" or "Promise"; "Done {date}" for finished items; due text "Today", "Overdue · {date}", or "{date}".
- Row buttons (by `aria-label`): "Mark “{text}” as done" / "Mark “{text}” as not done"; "Make a task from “{text}”" (title "Make a task"); "Edit “{text}”"; "Delete “{text}”".
- Delete confirm: the button reads "Delete “{first 18 characters}…”" and "Keep".

Edit form (`PromiseEditForm.tsx`): label "What is it?"; "Type"; "Due (optional)"; hint "Esc cancels"; buttons "Cancel" and "Save changes" (or "Saving…"). Validation: "Write what you are aiming for or promising."

Make-a-task dialog (`NextStepDialog.tsx`):

- Title: "Make a task". Description: "A small step you can do today towards “{text}”."
- Label: "Next step". Button: "Add to Today" (or "Loading tasks…" until the task list loads).
- Validation: "Write the step you will take."
- Task list failure: "Your tasks could not be loaded." with "Try again".
- Success toast: "Added “{title}” to Today" with action "Open".

Announcements and toasts (`PromiseLandPage.tsx`):

- "Added “{text}”." · "Saved “{text}”." · "Deleted “{text}”." · "“{text}” marked done." · "“{text}” marked not done."
- Done toast: "“{text}” marked done." with "Undo".

Server messages (`actions.ts`): "Write what you are aiming for.", "Keep it under 300 characters.", "That item no longer exists. Refresh the page.", "Request failed.", "Invalid input.".

### States

- **Loading**: the list is rendered from the server, so there is no separate loading state on this page.
- **Empty**: the example panel with greyed rows. The starters in the form fill the form; they do not save.
- **Error (add)**: the form error above the form; the text is kept.
- **Error (list action)**: the list error above the list.
- **Error (edit)**: the edit stays open with the text kept.
- **Success**: the list updates, the draw card updates, and the announcement is read aloud.

### Actions

- **Add**: saves the item at the top of the list. No confirm.
- **Draw one / Draw again**: picks one open item at random. No save.
- **Not this one**: draws again, leaving out the current item (only when more than one item is open).
- **Make a task**: opens the dialog; "Add to Today" creates the task. No confirm.
- **Mark done**: marks done; undo toast for 8 seconds.
- **Mark not done** (in the done list): reverses it.
- **Edit**: opens the row's inline form. Save or Cancel; Esc cancels.
- **Delete**: two taps. The first tap changes the button to "Delete “…”"; the second deletes. "Keep" cancels and returns focus to the trash icon.
- **Filter**: changes the visible list only.

### Data on this page

See [data.md](data.md) for the item fields.
