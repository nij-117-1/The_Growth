# Budget: design

## Layout

**Desktop (1366 × 768 and wider).** The shell is capped at `max-w-4xl`. The sheet is the main column on the left. Two panels stand on the right, about 18 rem wide: the summary (top) and saved months (below). The grid is `lg:grid-cols-[minmax(0,1fr)_18rem]`.

**Phone.** One column in this order: summary, sheet, saved months. The summary's totals come first, so the person sees what is left as they type the lines below.

## Patterns

- **Sheet**: one bordered card with a month field, the two groups of lines, and the actions.
- **Line row**: a name field, then an amount field and a remove button, in one row (wraps on phones). Height 44 px (`h-11`).
- **Summary**: three small tiles (money in, money out, left) and a sentence for screen readers.
- **Share bars**: one thin bar per money-out line, with its share of the total.
- **List**: "Saved months" is a bordered list; the current month is marked and pressed.
- **Two-tap button**: deletes a month.

## Colour roles

- **Primary action**: "Save this month".
- **Warning**: a negative "left" is shown in the destructive role, with the warning sentence.
- **Share bars**: primary fill on a muted track.
- **Muted text**: the privacy note, the unsaved note, and the names of "Left" and "Money in".
- **Surfaces**: tiles use a muted tint (`bg-muted/50`); cards use `bg-card`.

## Type and spacing

- Totals and amounts: semibold with tabular figures.
- Month heading in the summary: small, semibold, muted.
- Spacing: `space-y-4` between blocks; `space-y-2` in each group.

## Interaction rules

- **Destructive actions**: deleting a month is two taps; the armed label names the month ("Tap again to delete the sheet for {Month Year}").
- **Unsaved work**: "Changes not saved yet." is shown next to the save button. Switching months keeps typing for each month while the page is open.
- **Progressive disclosure**: the copy button appears only when it is useful (no typing yet).
- **Keyboard and screen readers**: every field has a label (`aria-label` on the line fields); the summary sentence is a status line (`role="status"`) so totals are read out when they change; save and delete messages use `role="alert"` for errors and `role="status"` otherwise.
- **Touch targets**: fields and buttons are 44 px (`h-11`, `min-h-11`, `size-11`) on phones.
- **Reduced motion**: no animation is used on this page.

## Exceptions to webui/AGENTS.md

- `BudgetSheet.tsx` has an "Adopted design" comment (design-lab, 2026-12-30). It differs on purpose: the month's totals sit above the lines on phones and beside them on desktop; there is a list of saved months and a share bar for each money-out line; "Copy last month" starts a new sheet from the latest saved one; unsaved typing is kept per month when switching months; phone rows stack the name above the amount so names are not cut off. The comment says the stored data and server actions are unchanged.
- The "Delete this month" uses the two-tap pattern (allowed by the house rules).
- Not checked: layout at phone and desktop widths, contrast, and dark mode (reading only).
