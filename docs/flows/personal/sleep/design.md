# Sleep: design

## Layout

**Desktop (wide window):**

- A page capped at a wide width, with the header across the top.
- Two columns from the large breakpoint up. The left column (wider) holds "Log a night" above "Last 4 weeks". The right column holds "Bedtime", "Tonight's wind-down", and "This week's experiment".
- The log form's three fields sit in a row from the small breakpoint up.

**Phone (narrow window):**

- One column. The order is: log form, last 4 weeks, bedtime, wind-down, experiment.
- Fields stack, the save button is full width, and feel choices are five equal cells.
- Personal area rules raise touch targets to 44 pixels and keep text at 16 pixels between the medium and large breakpoints, so phones do not zoom on focus.

## Patterns

- **Cards:** each section is a card with a border, a background card colour, and padding.
- **Form:** a native date field and time fields. The feel choices are radio chips.
- **Bars:** 28 thin columns with a dashed goal line across them. Each bar has a matching text list for screen readers.
- **List:** the four weekly rows, and the "Your nights" list.
- **Checklist:** five checkboxes with labels, each 44 pixels tall.
- **Disclosure:** "Your nights" is closed until opened.
- **Two-tap delete:** used for nights and for ending an experiment.
- **Calendar button:** outline style, with an icon.

## Colour roles

- **Primary action:** "Save night" and "I did it tonight" (primary background when not yet done).
- **Secondary action:** "Save bedtime", experiment choices, and the calendar reminder (outline).
- **Goal and bars:** the primary colour for nights that meet the goal; a grey colour for nights under the goal; the muted colour for no night logged; a dashed primary line for the goal.
- **Warning:** a muted-background box for the weekly under-goal line (not a red alert).
- **Error:** destructive text in a destructive-bordered box.
- **Muted text:** help lines, the count line, and the comparison line.
- **Selected feel choice:** primary tint with a primary border.

No raw colour codes are used. All colours come from theme tokens.

## Type and spacing

- Title: large bold. Card headings: large semibold.
- Body and labels: small, with the field text at the larger size on touch screens.
- Numbers in the trend and the hours line use tabular digits, so they line up.
- Spacing uses the project's usual gaps.

## Interaction rules

- **Destructive actions:** nights and experiments end with two taps. The first tap names the object ("Tap again to delete {date}", "Tap again to end it").
- **Replacing a night:** the form loads the existing night when the date is picked, and a notice says that saving replaces it. No extra confirm.
- **Optimistic update:** wind-down ticks show at once and are restored if the save fails.
- **Progressive disclosure:** "Your nights" is closed; the sentence explaining the wind-down time appears only when a bedtime is set.
- **Keyboard and screen readers:** each card is a labelled region. The hours line is a live region. The checklist is a labelled group. Bars have a text list.
- **Reduced motion:** the page has no motion of its own beyond the shared controls.

## Exceptions to webui/AGENTS.md

This screen is marked "Adopted design" in its source. The differences from the project rules, as written in that comment, are:

- The night log is one card at the top, with the usual times already filled in.
- The feel scale is five steps, and the hours preview is live.
- The last 28 mornings are bars against a goal line, instead of a row of small fields.
- Tonight's wind-down ticks are saved for each day.
- Bedtime has its own save button and says when it has saved.

The project rules still apply to accessibility, to keeping input and data, and to not misleading the person. The note "A pattern, not proof." is the screen's own wording on the experiment comparison.
