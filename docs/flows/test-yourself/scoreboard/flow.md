# Scoreboard: flow

One route, `/test-yourself/scores`. The steps are in the order a person meets them.

## Steps

1. **Open the app**. If there is no active path, the page shows the "First, choose where you are heading" state.
   - Branch: with no path, "Make my path" goes to My Path.
2. **Pick or add a measure**. With no measures yet, the page shows starter measures and "Make my own measure".
3. **Add a result** in the "Add a result" form beside the chart: type the value, pick the date, add an optional note, and save.
4. **Read the board**: the personal best, the latest result, the change since the last result, the progress to target, the chart and the history.
5. **Manage**: edit or delete a result in the history; change a measure's name, direction or target; delete a measure (two taps); download all results as a CSV file.

---

## Page 1: Scoreboard (one page, with its states)

**Identity**

- Route: `/test-yourself/scores`.
- Source: `webui/src/app/(authenticated)/test-yourself/scores/page.tsx` (server component) renders `webui/src/features/path/scores/components/Scoreboard.tsx` (client component).
- Route group: `(authenticated)` and `test-yourself` are folders. The real URL is `/test-yourself/scores`.

**Purpose**: track the numbers for the active goal, record results, and see the trend.

**Layout regions**

1. Header: the heading "Scoreboard" and one line under it.
2. The measure buttons (one per measure), and "Add measure".
3. The starter list and the measure form (when adding).
4. Two areas side by side on desktop: the measure details and history (left), and the result form (right).
5. The stats, the chart and the history (below the details).
6. "Download all results (CSV)".
7. The pack safety line at the bottom (for example: "This does not replace a doctor. Stop if something hurts, and get pain or injuries checked." for the sport pack).

**On-screen text**

- Heading: "Scoreboard".
- Header line with an active path: "The numbers that matter for: [goal]". Without one: "Track the numbers that matter for your goal."
- Empty state (no active path):
  - Heading "First, choose where you are heading".
  - Text "Make a path, such as “Run 800 m at national level”. Then this page keeps your results and shows your personal best.".
  - Three steps: "1. Name your goal" ("Make a path from a starter template."); "2. Pick a number" ("Race time, lifts, or practice hours."); "3. Add results" ("See your best and your trend.").
  - Example box: "Example only, not your data", "Race time · 800 m", "Personal best 2:05.4 · Latest 2:06.4 · Target 2:00".
  - Button "Make my path".
- No measures yet:
  - Heading "Pick your first number to track"; text "Choose one that matters for your goal. You can add more later.".
  - Starter buttons, each with a name and a hint. The list depends on the path's pack (`STARTERS` in `values.ts`):
    - Medicine and health care: "Mock exam score" ("Percent from a practice exam"), "Cases reviewed in a day" ("Study cases you worked through").
    - Sport and fitness: "Race time" ("For one distance, like 800 m"), "Lift weight" ("The weight on the bar for one lift"), "Jump distance" ("Long or high jump").
    - Any other field: "Focused practice" ("Hours in one day without distractions"), "Pieces finished" ("Work you completed, per week or per day").
    - Starters already used on the path are not offered again.
  - Button "Make my own measure".
- Measure buttons: group "Choose a measure"; each shows the name and "Latest [value]" or "No results yet". Pressed one is marked. Button "Add measure".
- Measure details:
  - Name (heading).
  - Line: "Higher is better" or "Lower is better"; then " · Target [value]" when a target exists; " · Target reached" when reached; " · [amount] to go from your best".
  - Progress bar labelled "Progress to the target for [name]", with text "N% of the way from your first result to your target".
  - Buttons "Change measure or target" and "Delete measure" (two taps: "Tap again to delete “[name]” and its N results").
- Empty measure: "No results yet. Add your first one and it becomes your starting point.".
- Stats (three boxes): "Personal best", "Latest", "Since last time". Under "Since last time", one of: "Shows after your second result"; "No change since last time"; "Better than last time"; "Worse than last time"; and, when there is a first result, "Since the first: [change]".
- Chart: a description of the form "Chart of [name]: N results, from [value] on [date] to [value] on [date]". With one result: "Add one more result to see how it changes over time.".
- History:
  - Heading "Results (N)"; "Personal best" tag on the best row.
  - Each row: the value, date and note, "Edit" (labelled "Edit [value]") and "Delete" (two taps).
  - "Show all N" or "Show fewer" when there are more rows than the first few.
- Result form: heading "Add a result: [name]". Fields: "Result (unit)" (placeholder "Example: 2:05.4", or "Example: 82" for percent, or "Example: 12.5" for a number), with help text "Minutes:seconds, like 2:05.4. Under a minute, just 58.4." (time) or "Just the number." (others); the date field; "Note (optional)". Buttons "Save result" (or "Save changes" when editing), and "Cancel".
- Saved message: "Saved." or "Saved. That is your new personal best.".
- Download button: "Download all results (CSV)" (shown when there is any result).
- Safety line: the pack's safety text (see the pack list in `webui/src/features/path/types.ts`).
- Error text (page): "Your scoreboard could not be loaded" (heading), "Your results have not been changed. Please try again.", button "Try again" (`scores/error.tsx`).

**States**

- **No active path**: the empty state with the steps and example.
- **No measures**: starter buttons and "Make my own measure".
- **Measure with no results**: the "No results yet" note and the result form.
- **Measure with one result**: stats show the best and the latest; "Since last time" says it shows after the second result.
- **Measure with results**: stats, chart and history.
- **Target reached**: "Target reached" is added to the line, and the progress bar is full.
- **Saving**: "Saving…" on the result button; "Adding…" for a starter.
- **Error**: a red alert under the form, with the text (for example "That could not be saved. Please try again." or "The scoreboard is full. Download your results, then delete some old ones.").
- **Loading**: "Loading your scoreboard" (hidden text) with grey placeholder blocks.

**Actions**

- Measure button: chooses the measure. Undo: choose another.
- "Add measure" or "Make my own measure": opens the measure form. Undo: "Cancel".
- Starter button: creates that measure with the suggested unit and direction. Undo: "Delete measure".
- "Save result": saves the result. Undo: "Edit" and change it, or "Delete" (two taps).
- "Edit" (history row): opens the result form for that row. "Save changes" saves it; "Cancel" closes it.
- "Delete" (history row): two taps, then removes the result.
- "Change measure or target": opens the measure form. The unit cannot change. "Save changes" saves it.
- "Delete measure": two taps, removes the measure and all its results.
- "Download all results (CSV)": downloads `scoreboard-[date].csv`.

**Data on this page**: see `data.md`.

---

## Measure form (page part)

**On-screen text**

- Heading: "New measure", or "Change “[name]”" when editing.
- Field "What do you want to measure?" (maximum 60 characters).
- Fieldset "What kind of result is it?": "A number", "A time", "A percent".
- Field "Unit (optional, like m, pages or dishes)" (shown for a number). The unit cannot change after a measure is saved.
- Fieldset "Which is better?": "Higher" or "Lower"; for a time, "Longer time" or "Shorter time".
- Field "Target (optional)", placeholder "Example: 2:00" for a time.
- Buttons "Add measure" (or "Save changes" when editing), "Cancel". While saving: "Saving…".
- Errors: "Give the measure a name."; "You already have a measure called “[name]”."; "You can have up to 20 measures on one path."; "Target: [reason]"; "That could not be saved. Check your connection and try again.".

**Actions**

- "Add measure": creates the measure and selects it.
- "Save changes": changes the name, target and direction. The unit is kept.
- "Cancel": closes the form without saving.

---

## Result form (page part)

**On-screen text**

- Label "Result (time)" for a time measure, or "Result (%)" for a percent, or "Result (unit)" with the measure's own unit for a number (for example "Result (kg)").
- Placeholder "Example: 2:05.4" (time), "Example: 82" (percent), "Example: 12.5" (number).
- Help line: "Minutes:seconds, like 2:05.4. Under a minute, just 58.4." (time) or "Just the number." (others).
- Label "Date". The date input cannot go past today (its maximum is today); the server allows one extra day for time zones.
- Label "Note (optional)".
- Buttons "Save result" (or "Save changes" when editing) and "Cancel" (shown only when editing a row).
- Messages: "Type a result first." and "That number is too long." (client checks); "Pick a date that is today or earlier." (server); and the server messages listed above.
