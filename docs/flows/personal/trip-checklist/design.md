# Trip checklist: design

## Layout

**Desktop (1366 × 768 and wider).** Page capped at `max-w-6xl`. The header and the "Next up" card sit across the top. The five fixed sections and "Your own items" form a two-column grid from `md`. The action row (roleplay link and "Start a new trip") sits below the grid.

**Phone.** One column in this order: header and progress, "Next up", then the sections in order, then "Your own items", then the action row. The "Mark done" button sits on the same card as the next item, so it is close to the top.

## Patterns

- **Section card**: one bordered card per section with its title and count on one line, then the checkboxes.
- **Checkbox row**: each item is a full-width label with a 44 px tall row (`min-h-11`), so the whole row is the touch target.
- **Next-up card**: a tinted card with a primary border, holding one action.
- **Finished card**: a tinted card with the result text.
- **Two-tap buttons**: for delete and for start a new trip.
- **Inline add form**: one text field and one button at the bottom of the own-items card.

## Colour roles

- **Primary action**: "Mark done", the "Add" button, the checkboxes (`accent-primary`).
- **Next up and finished**: primary tint and primary border.
- **Destructive**: the armed "Tap again…" state uses the destructive fill; the error notice uses the error role.
- **Muted text**: section counts, the status line, the footnote, and the "Next up" label.
- **Surfaces**: section cards use `bg-card`.

## Type and spacing

- Title: 2xl bold. Section titles: semibold. Item labels: small text with `break-words`.
- Spacing: `space-y-4` on the page; `gap-4` in the grid.

## Interaction rules

- **Destructive actions**: two taps. The armed label names what happens ("Tap again to delete this item"; "Tap again to untick everything"). Start a new trip disarms when focus leaves it (`onBlur`), so it does not stay armed.
- **Progressive disclosure**: the own-item list shows its hint only when empty; "Next up" hides when all items are ticked.
- **Keyboard and screen readers**: each checkbox has its label. The progress bar is `role="progressbar"` with min, max and now values. The status line is `role="status"`. Errors use `ErrorState` (alert).
- **Touch targets**: rows are 44 px tall on phones.
- **Reduced motion**: the progress bar transition uses `motion-reduce:transition-none`.

## Exceptions to webui/AGENTS.md

- `TripChecklist.tsx` has an "Adopted design" comment (design-lab, 2026-12-30). It differs on purpose: a progress bar and a "Next up" step sit above the lists so the main action is near the top on phones; each section shows its own count; the finished state says what was saved and what to do next; a failed change can be retried; "Start a new trip" disarms when focus leaves it. The comment says the layout, data and activity-log link are unchanged.
- The "Start a new trip" button does not use the undo pattern. It uses the two-tap pattern, which the house rules allow.
- Not checked: layout at phone and desktop widths, contrast, and dark mode (reading only).
