# Weekly Review: design

## Layout

**Desktop (wide window):**

- A page capped at a wide width.
- Header across the top, with the week buttons in a row below it.
- From the large breakpoint up, two columns: the review form on the left (wider), and the recap panel with "Earlier weeks" stacked on the right.

**Phone (narrow window):**

- One column. The order is: header, week buttons, the form (last week's change, facts, questions, save line), recap, earlier weeks.
- Week buttons wrap. Buttons are at least 44 pixels tall.
- The save button is full width.

## Patterns

- **Header:** icon, title, and one line of description, with an outline button on the right.
- **Week buttons:** a group of two buttons; the open one uses the secondary style.
- **Change-check box:** a bordered fieldset with three choice labels. The chosen one has a primary border and tint.
- **Fact chips:** outline buttons with a plus icon (or a check icon once added). Disabled once added.
- **Text areas:** three labelled, multi-line fields.
- **Recap panel:** a bordered card with four sections, each a link to its source page and a short list.
- **Earlier reviews:** a list of collapsed rows (disclosure), with the example card when empty.
- **Two-tap delete:** ghost style, switching to destructive style on the first tap.

## Colour roles

- **Primary action:** "Save review" and "Update review" (primary when enabled).
- **Selected week:** secondary button style.
- **Unselected week:** ghost style.
- **Selected change choice:** primary border and primary tint.
- **Unsaved status:** bold, primary-foreground text. **Saved or not saved status:** muted text.
- **Error:** destructive text.
- **Recap links:** the foreground colour with an underline on hover.
- **Muted text:** help lines and "None this week." and "Could not load".
- **Example card:** a dashed border in the default border colour.

No raw colour codes are used. All colours come from theme tokens.

## Type and spacing

- Heading: large bold (from the shared header).
- Section headings: large semibold in the recap; small semibold in the fact section.
- Labels: small medium. Text areas use the standard size.
- Spacing uses the project's usual gaps.

## Interaction rules

- **Destructive actions:** deleting an earlier review takes two taps. The armed label names the week ("Tap again to delete week of {date}"). Leaving the button clears the armed state.
- **Unsaved text on week change:** the form is keyed by week, so switching weeks loads that week's saved text. Unsaved text is not kept across a week change.
- **Unsaved status:** the status line says whether changes are unsaved, saved, or not saved yet.
- **Toasts:** confirm saves and explain the length limit in plain words.
- **Keyboard and screen readers:** the week choice is a labelled navigation group with the current page marked; questions have labels; fact buttons have labels that say what will be added; the status line is a status region; the error is an alert region.
- **Reduced motion:** the page has no motion of its own.

## Exceptions to webui/AGENTS.md

This screen is marked "Adopted design" in its source. The differences from the project rules, as written in that comment, are:

- Last week's chosen change is checked first.
- Facts from the week can be added with one tap.
- The save state (unsaved, saved) sits beside the button.

The project rules still apply to accessibility, to keeping input and data, and to not misleading the person. The page's own line "not sent to any AI model" is kept as shown.
