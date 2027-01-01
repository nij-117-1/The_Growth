# The Edge: flow

## Pages in order

The Edge is one page (`/gym/edge`). It has three phases for the selected line. The phase depends on the line's state.

1. **Choose a line**: add one, or pick one from "Your lines". With no lines, the empty state shows starters.
2. **Call** ("Your bar" panel): the bar for the next level. Make your call.
3. **Attempt**: the task, the clock, your answer. Send it, or stop.
4. **Result**: the checks, cleared or not, the drill, and your calls.

Branches:

- No lines → starters ("Saying no politely", "Explaining a technical idea simply", "Apologising without excuses") or your own name.
- Add line → the new line is selected. The line limit is 12.
- Pick a line → its call phase (or attempt, when a bar is open).
- Call → Yes, I will or Probably not → task appears → clock starts → attempt.
- Attempt → Send it → result. Time up → "Time is up. You can still send it for feedback, but it will not clear the bar."
- Attempt → Stop (two taps) → a miss → result.
- Result → One more, harder / Your bar → call phase for the next level.
- Result → Task and your answer (details) → the drill → Check this part.
- Remove this line (two taps) → the line disappears.

---

## The page

### Identity

- Route: `/gym/edge`.
- Source: `webui/src/app/(authenticated)/gym/edge/page.tsx`. Component: `Edge.tsx`.
- Title: "The Edge | Mind Gym".
- Page heading: "The Edge".

### Purpose

Push one skill up a ladder of harder bars, by predicting, typing under a clock, and drilling the rule that broke.

### Layout regions

1. Header: "The Edge" and the description: "Pick a skill, call your shot, then type your answer against the clock. The judge checks each rule and you drill only the one that broke. Tasks and answers go to your AI model."
2. Line switcher (phones): a row of chips, one per line.
3. Side column "Your lines" (wide screens): the add form, then the list of lines.
4. Main panel: the current phase for the selected line.

### On-screen text

Lines:
- Heading "Your lines".
- Add field: label "Skill to push", placeholder "Name a skill, e.g. saying no", max 80 characters.
- Button "Add line" (or "Adding…").
- Starter line: "Start with one of these, or name your own skill above."
- Empty state heading: "No lines yet."
- Explanation: "A line is one skill you can show by typing. You start at level 1 and move up one bar at a time." and three steps: "Make your call: will you clear the next bar?", "Type your answer before the clock runs out.", "The judge checks each rule. You drill only the rule that broke."
- Remove: "Remove this line"; confirm: "Tap again to remove “<name>” and its history".
- Status words: "Adding…", "Removing…", "Setting your bar…", "Checking that one part…", "Judging your answer…", "Closing the bar…", "Loading your lines…".

Call phase:
- Heading lines: "Top of the ladder: level 10 again", "One more, harder: level N", or "Your bar: level N".
- "What changes: <change>" (not at the top).
- Rules list for the bar.
- Text "Make your call first. The task appears after it, and the clock starts then."
- Buttons: "Yes, I will" and "Probably not".
- "All 10 levels" (collapsible): each level's change, with "· cleared" or "· next".

Attempt phase:
- "Task, written by AI" (label above the task).
- Clock: m:ss.
- "Time is up. You can still send it for feedback, but it will not clear the bar." (when time is up).
- Field aria "Your answer".
- Buttons "Send it" (or "Judge it again" after a send) and "Stop" (then "Tap again: this counts as a miss").
- Note: "Sending shares the task and your answer with your AI model for judging."
- A draft is kept in the browser while you type.

Result phase:
- Heading: "Cleared level N", "Level N not cleared yet", with ". You said you probably would not." when it applies.
- Checks: each with "Met" or "Not met" icon (labels "Met", "Not met"), and the check's note.
- Checks from the app: "Sent within N seconds." with "You took N seconds."; "At most N words." with "You wrote N words."
- Judge line: "Time and word count are measured. The other checks are judged by AI and can be wrong."
- Drill (collapsible "Task and your answer"): the task and your answer; field "New version for the drill"; note "Sends this one rule and your new version to your AI model. Nothing is saved."; button "Check this part"; result "That part holds now. " or "Not yet. " and the note.
- Calls panel "Your calls on this line": "You said “probably not” N time(s) and cleared N of those." or "You have not said “probably not” yet."; "You said “yes, I will” N time(s) and missed N." or "You have not said “yes, I will” yet."

### States

- **No lines**: the starters and the explanation.
- **Loading**: "Loading your lines…".
- **Error**: "Something went wrong. Your text is kept. Try again." The typed answer stays.
- **Pending**: the status words above on the buttons; buttons disabled.
- **Time up**: the warning line; sending is still possible but cannot clear.
- **Judge failure**: the page reloads the lines so the state is correct; the result is shown when the judge returns.

### Actions

- Add line: creates a line (no confirm).
- Pick a line: selects it (no save).
- Yes, I will / Probably not: records the call and starts the clock (no confirm).
- Send it: saves the answer and judges it (no confirm).
- Stop: two taps; closes the bar as a miss.
- One more, harder / Your bar: shows the next bar's call phase.
- Check this part: a drill on one rule; nothing is saved.
- Remove this line: two taps; deletes the line and its history.

### Data on this page

See [data.md](data.md).
