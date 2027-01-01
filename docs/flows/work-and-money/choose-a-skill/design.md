# Choose a skill: design

## Layout

**Desktop (1366 by 768 and wider).** A two-column grid. The answers card is narrow on the left; the ideas fill the right. The demand-and-pay card spans both columns at the bottom.

**Phone.** One column. The answers come first, so a person can change them and see the ideas update below. The interests sit in two columns on small phones and one column on desktop.

## Patterns and where they appear

- **Checkbox group**: the four interests, and the materials checkbox.
- **Select**: the weekly hours.
- **Idea card**: each of the three ideas, with a heading, a button, the trial and the reason chips.
- **Reason chips**: small rounded labels under each idea.
- **Folded card**: the demand-and-pay section at the bottom.
- **Dashed hint**: the empty-interest explanation.

## Colour roles

- Primary accent: the checkboxes.
- Muted text: hints, reasons, the folded summary's "Show" and "Hide" labels.
- Emphasis text: the example name in the hint, and the trial label.
- Surface: cards use the card surface; the hint uses a dashed border.

Raw colour values are not used in this app's own code.

## Type and spacing

- Page title large and bold; card headings semibold.
- Field text is 16 pixels on tablets (`work/layout.tsx`).
- Checkbox rows and links are at least 44 pixels high.
- Reason chips are small text; the idea trial is normal size.

## Interaction rules

- Changes apply at once; there is no submit button.
- "Not this one" is reversible from the page; nothing is lost because nothing is saved.
- External links are marked as opening in a new tab with the safe link attributes.
- Keyboard and screen reader: checkboxes are labelled by their text; the status line announces changes; the reason list has a label.
- Reduced motion: no animation on this page.

## Exceptions to the project UI rules (webui/AGENTS.md)

- The page carries an "Adopted design" note (design-lab, 2026-12-30). Its stated differences:
  - No submit button: the three ideas update as the answers change.
  - Each idea says why it is shown.
  - "Not this one" swaps an idea for the next best one.
  - The answers sit in a side column on desktop and above the ideas on phones.
  - The demand and pay links are folded under one summary.
- "Start over" does not ask for a confirm. Nothing is saved, so nothing is lost; the code gives no other reason.
