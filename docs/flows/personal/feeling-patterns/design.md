# Feeling patterns: design

## Layout

**Desktop (wide window):**

- A page capped at a wide width, with the header across the top.
- A full-width summary card below the header: the lead line on the left, and the "Check in now" button on the right.
- From the large breakpoint up, two columns: the three note-and-pattern cards on the left, and the monthly rating on the right. Cards in each column align to the top.

**Phone (narrow window):**

- One column. The order is: summary card (lead line, then the button full width), "What usually helps you", "Check-in patterns", the note card, then "Monthly self-rating".

## Patterns

- **Summary card:** a wide card with the lead line and one action.
- **Skill list:** each skill with its name, its count, and a bar.
- **Progress bar:** a thin bar (labelled, with a value text) used for progress toward patterns and for each skill.
- **Empty state:** an icon, a title, a worked example, and a link.
- **Note form:** a text area with a save button and a list of saved notes.
- **Rating form:** a disclosure element with five groups of five chips in a grid (three across on phones, five across from the small breakpoint up).
- **Two-tap delete:** used for notes, moments, and ratings.

## Colour roles

- **Primary action:** the "Check in now" button's outline style and the rating's save button (primary when enabled).
- **Bar fill:** the primary colour.
- **Bar track and disabled:** the muted colour.
- **Muted text:** the helper lines, the counts in brackets, the "Strength usually goes from" line, and the footer.
- **Destructive:** the error alert text and a delete button in its armed state.
- **Selected rating chip:** primary background with primary text.

No raw colour codes are used. All colours come from theme tokens.

## Type and spacing

- Title: large bold (via the shared header).
- Lead line: base size; the skill name in the lead line is semibold.
- Card headings: semibold.
- Body text: small. Notes: small, and the date is muted.
- The rating grid uses small text, with tight line height inside each chip.

## Interaction rules

- **Destructive actions:** every delete uses two taps and names the object in the armed label. Deleting all moments and deleting all ratings are both named.
- **Progressive disclosure:** the rating form is closed once rated; the skill list and note list show the top items only (the ten newest notes).
- **Monthly limit:** one rating per month. The helper line explains that saving again replaces it.
- **Keyboard and screen readers:** each bar has a label and value text; each rating answer is a real radio control; the status line is a status region; the error line is an alert region; the disclosure summary has a focus ring.
- **Reduced motion:** the bar width transition and the disclosure arrow's rotation are switched off when reduced motion is set.

## Exceptions to webui/AGENTS.md

This screen is marked "Adopted design" in its source. The differences from the project rules, as written in that comment, are:

- The page opens with one lead line (the skill that has worked, or progress to patterns) and a next action.
- Each helpful skill shows a bar of how often it worked.
- The monthly rating is a compact grid of three, then five, instead of wrapped chips, and it stays closed once rated.

The project rules still apply to accessibility, to keeping input and data, and to not misleading the person. The wording "Slow skills have flat weeks, and that is normal." is the screen's own reassurance.
