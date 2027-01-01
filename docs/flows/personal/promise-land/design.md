# Promise Land: design

## Layout

**Desktop (1366 × 768 and wider).** The page is capped at `max-w-6xl`. Layout uses container queries (`@3xl`), so the split depends on the room the page has, not the window. Left column: the add form, the From My Path panel, the progress strip and the list. Right column (about 300 px): the draw card, sticky under the navigation bar.

**Phone.** One column in this order: add form, From My Path, draw card, progress strip, list. The draw card sits right under the form, so a drawn item is close to the add button.

## Patterns

- **Form**: a bordered card with one text field, one primary button, and optional type and date fields that appear after the person starts typing.
- **Card (draw)**: a bordered card with the drawn item in a tinted panel.
- **Row (list item)**: a bordered card with a round toggle on the left, the text and badges in the middle, and action icons on the right. On phones the actions drop to a second line.
- **Collapsible**: "Done" and "From My Path" use native `<details>`.
- **Strip**: three small stat cards (progress).
- **Dialog**: "Make a task".
- **Filter**: three toggle buttons.

## Colour roles

- **Primary action**: the add button, "Mark done", "Draw one" (primary fill or outline).
- **Drawn item highlight**: a primary-tinted panel with a primary border.
- **Warning or overdue**: overdue dates and the delete confirm use the destructive role (`text-destructive`). The "Due or overdue" detail is destructive text.
- **Done items**: muted text with a strike-through.
- **Muted text**: hints, badges and dates (`text-muted-foreground`).
- **Surfaces**: cards use `bg-card`; borders use the default border token.

## Type and spacing

- Page title: 2xl on phones, 3xl from `sm`.
- List text: small, medium weight. Item text breaks long words (`break-words`).
- Space between blocks: `space-y-6` on the page, `space-y-2` between list rows.

## Interaction rules

- **Destructive**: delete is a two-tap button; the second label names the item ("Delete “…”"). Focus moves to the confirm button, and Keep returns focus to the trash icon.
- **Undo**: marking done shows an undo toast for 8 seconds.
- **Progressive disclosure**: the add form's type and date fields appear only after typing; the From My Path panel and the Done list are collapsed.
- **Keyboard**: Esc cancels an inline edit. Submitting the add form keeps focus in the text field for the next item.
- **Screen readers**: changes are announced through a polite, visually hidden status region. Errors use `role="alert"`. The draw result uses `role="status"`.
- **Reduced motion**: the draw animation runs only when motion is allowed (`motion-safe:`), and the toggles use `motion-reduce:transition-none`.

## Exceptions to webui/AGENTS.md

- `PromiseLandPage.tsx` has an "Adopted design" comment (design-lab, 2026-12-30). It differs on purpose: a progress strip (open, due or overdue, done this week) sits above the list; the draw card says how the draw is weighted and confirms a Mark done with the next step; an empty list shows greyed example rows instead of only a message.
- The add form's starters fill the form but do not save, so the person still taps Add.
- Not checked: layout at phone and desktop widths, and dark mode, which were read from classes only.
