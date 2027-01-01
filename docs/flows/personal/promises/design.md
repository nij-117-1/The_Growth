# Promises I made: design

## Layout

**Desktop**
- One centred column, about 768px wide (`max-w-3xl`).
- The add form sits in one row: the text field takes most of the width, the **Add** button sits at the end.
- The sections stack in one column, each with a small heading and hint.

**Phone**
- One column. The add form stacks: the field on top, **Add** full width below.
- Each promise card has its buttons in a two-column grid, then wraps to full-width rows on wider phones.
- The text field is 44px tall and 16px text so the phone does not zoom on focus.

## Patterns

- **Add form**: a single text field with a button.
- **Status line**: a small text line under the form (saving, or a confirmation).
- **Section**: a heading with a count, a one-line hint, and a list of cards.
- **Promise card**: a bordered card with the text, a short status line and the action buttons. Kept cards use the muted text colour.
- **Empty state**: a centred card with a title, a line of text and example buttons.
- **Two-tap delete**: one button that changes to "Tap again to delete" when armed.

## Colour roles

- Primary action: the **Add** button (filled).
- Secondary actions: "Kept it", "Still working on it", "Reopen" (outline and ghost).
- Error: destructive colour for the error alert and for the armed delete button ("Tap again to delete").
- Kept: muted text on the card.
- Muted text: hints, status lines and "Made {date}." lines.

Colours are theme tokens.

## Type and spacing

- Promise text is medium weight, base size.
- Status lines are small and muted.
- Spacing 20px between sections on desktop; 24px between sections on phones.

## Interaction rules

- Adding does not need a confirm; deleting does (two taps).
- "Still working on it" and "Reopen" are reversible, so they do not need a confirm.
- The page avoids a score or streak: counts only. The copy says so in the code comment.
- Keyboard: all controls are reachable; the example buttons move focus to the field on use.
- Screen readers: the status line is `aria-live="polite"`; the error is an alert; the delete button has a hidden label with the promise text.
- Reduced motion: no animation.

## Differences from the project UI rules (`webui/AGENTS.md`)

- The page comment says it was designed in design-lab (2026-12-30) and lists its differences on purpose: the weekly check is its own section at the top, sections group promises by what needs doing, and kept items read quieter.
- The "Not kept" note offers a practice link rather than a confirm. That is a help link, not an action, so no exception is needed.
- No other exception was found.
