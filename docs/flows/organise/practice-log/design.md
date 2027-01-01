# Practice Log: design

## Layout on desktop

- A centred column. The week strip sits above the tabs, full width.
- The tabs sit in one row at the top of the content.
- Log: the form in a fixed-width column (about 26 rem) beside the saved sessions list on large screens; stacked on narrower ones.
- Timer: the large time display centred, with the presets and the custom section below.
- Insights: stat cards in a row, the weekly bars beneath, and the table at the bottom.

## Layout on a phone

- The week strip stays a row of seven day cells (a seven-column grid) with the total above it.
- The tabs fill the width; each tab is at least 44 px tall.
- The form fields stack; the quick minute buttons wrap into a row.
- Session cards stack their buttons; the Edit and debrief buttons take full height.
- The timer's large digits scale down on small screens; the controls become a full-width row.

## Patterns

- **Tabs**: Log, Timer, Insights (links on the same page).
- **Form**: the log form with a disclosure for "Details".
- **List**: saved sessions, newest first, as cards.
- **Stat cards**: this week, target, streaks.
- **Chart**: eight bars, each labelled with its week, plus a table with the same data.
- **Empty state**: text with an example card marked "Example, not saved".
- **Two-tap delete**: the delete button changes to "Tap again to delete".
- **Debrief card**: a card with the AI-generated badge and the not-advice note.

## Colour roles

- **Primary action**: Save session, Start, Save as session.
- **Secondary action**: Edit, Reset, AI debrief.
- **Destructive**: the delete button after the first tap.
- **Warning**: the overload note ("A gentle heads-up.").
- **Muted text**: hints, the "Next time" note, the not-advice note, and the week dates.
- **Status**: the badges "AI-generated" and "Early" style.

Raw colours are not recorded here.

## Type and spacing

- Page heading: bold, smaller on phones.
- Numbers in the stats and the timer use tabular figures so they do not shift.
- Field hints are small and muted.

## Interaction rules

- **Destructive actions**: delete needs two taps; the second tap names the session.
- **Undo**: none. Edits overwrite; deletes are final.
- **Progressive disclosure**: the "Details" section (date, type, skill, notes) is a disclosure; the custom timer section is collapsed by default.
- **Keyboard**: tabs, buttons, and fields are normal controls. The timer's Start and Pause are buttons.
- **Screen readers**: the timer's time has an accessible name; each chart bar has a text label; the target bar is a labelled progress bar; the table has a caption.
- **Reduced motion**: the timer does not depend on motion. The screen is kept awake while the timer runs, where the browser allows it.

## Exceptions to webui/AGENTS.md

- The week strip is above the tabs so progress shows on every tab. The code comment says this is a deliberate design choice.
- Two-tap delete is used instead of a dialog; no reason beyond the pattern is given.
- Open question: `webui/AGENTS.md` was not compared line by line.
