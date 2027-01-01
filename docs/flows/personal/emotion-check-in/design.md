# Emotion check-in: design

## Layout

**Desktop (wide window):**

- A page capped at a wide width. The back link and header sit at the top.
- From the large breakpoint up, two columns: the form on the left (wider), and "Past check-ins" on the right (narrower).
- Inside the form, the family and word choices wrap across the row.

**Phone (narrow window):**

- One column. The order is: the "same as last time" button, family choices, words, strength, trigger, need, matched action, save, status, next-step links, then "Past check-ins" below.
- Chips and buttons are at least 44 pixels tall.
- The save button is full width.

## Patterns

- **Form:** stacked field groups. Choices are radio chips, and the needs are toggle buttons.
- **Matched action card:** a bordered card with the action's steps and a timer.
- **Save hint:** a muted line under the save button that says what will be saved.
- **History list:** a disclosure element per row (closed by default), with the word and date as its summary.
- **Summary line:** a short muted sentence above the rows.
- **Example:** a text sentence with a small outline button beside it.

## Colour roles

- **Primary action:** "Save check-in" and the selected chips (primary background).
- **Secondary action:** "Same as last time" and "Use this example" (outline), and "Delete all" (ghost).
- **Destructive:** the error line, and a delete button in its armed state.
- **Muted text:** the intro, the save hint, the summary line, the trigger text, and the "Needed" line.
- **Matched action card:** card surface with a border.
- **Safety note:** accent background, accent text, and ring-coloured border.

No raw colour codes are used. All colours come from theme tokens.

## Type and spacing

- Title: large bold. Intro: small muted.
- Section headings: semibold.
- Body text: small. Status lines: small.
- Spacing uses the project's usual gaps.

## Interaction rules

- **Destructive actions:** delete uses two taps and names the object ("Tap again to delete “{word}”", "Tap again to delete all {n}"). Blur disarms nothing on this screen; the armed state stays until another tap.
- **Fill-in is not saving:** "Same as last time" and "Use this example" only fill the form. The person still presses save.
- **Repeat check-in in two taps:** choose the repeat button, then save.
- **Progressive disclosure:** each history row is closed until opened; the matched action appears only after a save.
- **Keyboard and screen readers:** choices are real radio controls; need buttons carry a pressed state; the save hint is linked to the save button; the status line is a status region; the error is an alert region.
- **Reduced motion:** the timer and screen have no motion of their own beyond the shared controls.

## Exceptions to webui/AGENTS.md

This screen is marked "Adopted design" in its source. The differences from the project rules, as written in that comment, are:

- A "same as last time" shortcut and an example that fills the form in one tap, so a repeat check-in takes two taps.
- The save line names what will be saved.
- A saved check-in leads to the next step (what helps, back to Feel) instead of ending.
- The history opens with a short summary (this week, most often).

The project rules still apply to accessibility, to keeping input and data, and to not misleading the person.
