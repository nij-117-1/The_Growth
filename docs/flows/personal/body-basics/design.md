# Body Basics: design

## Layout

### Desktop

- Content capped at a wide maximum (`max-w-6xl`).
- Header row: title on the left, age select on the right.
- "For today" card full width.
- Four "Today so far" link cards in a row.
- Seven-day strip full width.
- Two columns from the large breakpoint: Sleep and Water and food on the first row, Movement and 5 minute check on the second. Cards stretch to the same height in a row.
- "Daily care and your data" card full width at the bottom.

### Phone

- One column in the same order. "Today so far" uses two columns.
- Seven days are shown as seven narrow columns, with the date number and the four dots.
- Plate habits are full-width buttons.

## Patterns

- **Card**: one bordered card with a heading, text and actions. Used for every block.
- **Step card**: the "For today" card, with one title, one reason and one primary button.
- **Link tile**: a small card for one daily area, showing a label and a value.
- **Dot strip**: seven day columns, each with four dots (sleep, water, food, movement).
- **Stepper**: minus and plus icon buttons around a count, used for water.
- **Toggle button**: a full-width button with a check or circle icon, pressed when on. Used for plate habits.
- **Form row**: a label above an input; the movement form wraps its fields onto lines.
- **Disclosure**: "Recent entries" is a native details element, closed by default.
- **Two-tap delete**: the first tap turns the button red with the confirm text; the second deletes.

## Colour roles

- **Primary action**: "Start" on the step card and the "Add" buttons; filled plate toggles when on.
- **Secondary action**: outlined buttons for links and changes.
- **Logged dot**: primary fill. **Not logged dot**: outline only in the muted colour.
- **Muted text**: examples, advice and explanations.
- **Danger text and border**: save errors and the delete action.
- Cards, dots and bars use theme tokens (card, border, primary, muted, destructive). No raw colour codes appear in `BodyHome.tsx`.

## Type and spacing

- Page heading large and bold. Card headings semibold. Step title extra large and bold.
- Numbers use tabular figures so that counts line up.
- Buttons and inputs are at least 44px tall.

## Interaction rules

- **Destructive actions**: two taps with a confirm that names what will go. The code says the confirm names sleep, water, movement and checks; see Open questions in `README.md`.
- **Keeping input**: the movement form clears its minutes only after a successful save. The check form clears only after a successful save.
- **Progressive disclosure**: the check form opens on request; "Recent entries" is closed; the safety note sits under the "For today" step.
- **Missed days**: shown plainly, with no penalty, as the code's comment says.
- **Keyboard and screen readers**: icon-only buttons have labels. The glass count is a status region. Each day column in the strip has a hidden sentence that summarises it for screen readers.
- **Reduced motion**: no motion is used on this page.
- **Exceptions to `webui/AGENTS.md`**: the file is marked "Adopted design (design-lab, 2026-12-30)". The code gives this reason: a "Today" progress row and a seven-day dot strip sit above the logging cards so progress is visible at a glance; empty states give a real example; the plate habits and water cards keep their own order and layout; the grid stretches cards instead of leaving gaps. The page has no other exception that was found on reading.
