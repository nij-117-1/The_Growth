# Body and recovery: design

## Layout

**Desktop (wide window):**

- A page capped at a wide width.
- Heading and intro across the top; the link to the Body page below them.
- Today's guide as a full-width card with an icon on its left.
- From the large breakpoint up, two columns: the form on the left (wider), and "Your last 7 days" with "Weekly load" stacked on the right.
- "Your entries" full width below.

**Phone (narrow window):**

- One column. The order is: guide, form, save message, last 7 days, weekly load, entries.
- Answer scales show five (or ten) equal cells in a row; ten-point scales wrap to two rows from the small breakpoint up.
- Buttons are full width on phones; the save button is at least 44 pixels tall.

## Patterns

- **Guide card:** an icon, a title, a sentence, and optional reasons. A care box appears under it when needed.
- **Scale:** a row of numbered radio cells with a text legend, low and high labels, and a "Clear" control.
- **Disclosure:** "Training, effort and note (optional)" is closed by default and opens itself when the saved entry uses it.
- **Week list:** seven rows, each with a date, a detail line, and a thin load bar.
- **Totals list:** four labelled rows.
- **Entry list:** rows with the date, the summary, the note, and two buttons (edit, delete).
- **Two-tap delete:** the armed state changes the colour and the label, and resets after 5 seconds.

## Colour roles

- **Primary action:** "Save today" and the selected scale cell (primary background with primary text).
- **Guide icon:** primary colour.
- **Care box:** destructive border and a light destructive background (a warning for health prompts).
- **Sleep note and weekly-load note:** muted background with a border.
- **Load bars:** primary colour on a muted track.
- **Muted text:** help lines, the footer, the day details, and the privacy text.
- **Pain noted:** destructive text.
- **Preview label:** muted.

No raw colour codes are used, except that the care box uses a theme token with an opacity. All colours come from theme tokens.

## Type and spacing

- Heading: large bold. Guide title: extra-large bold.
- Section headings: large semibold.
- Body and labels: small.
- Numbers in totals and loads use tabular digits.
- Spacing uses the project's usual gaps.

## Interaction rules

- **Destructive actions:** single entries and all entries are deleted with two taps. The armed label names the object ("Tap again to delete {date}", "Tap again to delete all {n} body log entries"). The single-entry arm resets after 5 seconds.
- **Saving replaces:** the form warns that saving replaces an existing entry for the day.
- **Live preview:** today's guide changes as the person types, and says it is not saved yet.
- **Progressive disclosure:** the optional training and note section is closed by default; older entries show in pages.
- **Keyboard and screen readers:** scales are radio controls with a visible focus ring; the guide and messages are status or alert regions; each icon-only clear control has a label; the list's edit and delete buttons have labels that name the day.
- **Reduced motion:** the save spinner runs only when motion is allowed; the disclosure arrow's rotation is switched off when reduced motion is set.

## Exceptions to webui/AGENTS.md

This screen is marked "Adopted design" in its source. The differences from the project rules, as written in that comment, are:

- The quick check comes first, and the optional part is collapsed.
- Today's answer previews as the person types, labelled "not saved yet".
- The save result names the next step ("Open Today").
- Empty states show a worked example that is never saved.

The project rules still apply to accessibility, to keeping input and data, and to not misleading the person. The example guide line is labelled as an example and is not saved.
