# Food diary: design

## Layout

**Desktop (1366 by 768 and wider)**
- Content capped at `max-w-6xl`.
- Header with title and the **Add meal** button at the top right.
- Day navigation centred below the header.
- Two columns: left has the day summary and the meals; right has the vitamins and minerals and the supplement shelf.
- Two columns again below: the week notes (left) and the 7-day chart (right).
- "Your data" at the bottom, full width.
- The **Add meal** bar is hidden on desktop.

**Phone**
- One column in this order: header, day navigation, day summary, meals, vitamins and minerals, supplement shelf, week, chart, your data.
- A fixed bar at the bottom holds one full-width **Add meal** button (44px tall), with a background and top border so it stays visible while scrolling. Bottom padding leaves room for it.
- Day navigation buttons are 44px tall on phones and full-width in three parts.

## Patterns

- **Cards**: each section is a card with a title and a one-line description.
- **Stat row**: calories in large type with the unit "kcal" in small muted type; macro boxes in a grid of three (two on phones).
- **Progress bar**: for the calorie target and each nutrient.
- **List rows**: meals and supplements, each with a badge for basis and an optional "Edited" badge.
- **Disclosure**: "All nutrients" is collapsed with native details.
- **Dialog**: the add and edit screen, with two steps (input and review).
- **Bar chart**: seven columns, one per day, the selected day highlighted; each column is a button with a label.
- **Notice card**: the consent card with a bulleted list and one button.

## Colour roles

- Primary action: "Add meal", "I understand, start my diary", "Estimate" and "Save".
- Selected: the chart's selected day and the selected day button.
- Warning: the "Still low so far" list uses the muted and primary tints; "Edited" and "AI estimate" badges are outline badges.
- Error: destructive border and text for errors, and the two-tap delete button (armed state) in the destructive colour.
- Muted text: notes, units, timestamps, hints.
- Over target: the text "kcal over" is shown in plain muted text; the colour does not signal a failure.

Colours are theme tokens only.

## Type and spacing

- Page title is the largest text; section titles are medium weight.
- Calories use large, tabular figures so columns line up.
- Field text is 16px on touch devices (to avoid zoom on focus), per the Personal layout rule.
- Spacing 24px between sections on desktop, 16px on phones.

## Interaction rules

- **Two-tap confirm** for every delete: the first tap changes the button to "Tap again" (or "Tap again to delete everything") for about four seconds; the second runs it. This is the project's two-tap pattern.
- **Progressive disclosure**: the dialog's review step appears only after an estimate; "All nutrients" is collapsed.
- **Consent first**: nothing else on the page is shown until the notice is accepted.
- **Calorie target**: a low target (under 1,200 kcal, or any target for under-18s) needs a tick-box, explained in the error text.
- **Keyboard**: every button and field is reachable; the dialog is the shared dialog component (focus handling comes from that component); the chart days are buttons with `aria-pressed`.
- **Screen readers**: status messages are `role="status"` while saving; errors use `role="alert"`; icon-only buttons have labels such as "Edit {name}".
- **Reduced motion**: the loading spinner spins; no other motion is used.

## Differences from the project UI rules (`webui/AGENTS.md`)

- The file header says the page was designed in design-lab (2026-12-30) and lists the differences on purpose: two fixed columns on desktop, and one Add button fixed at the bottom on phones.
- The chart's colour for the selected day uses the primary tint, which is a theme token. No hard-coded colours were found in the components read.
- The project rule on AI output (label it, say what data goes out, allow regenerating or correcting) is met: outputs are labelled "AI estimate", the notice says what is sent, and the review step allows correction. Regenerating is done by pressing Estimate again.
