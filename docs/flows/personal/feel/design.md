# Feel: design

## Layout

### Desktop

- One column, capped at a maximum width of 6xl (the `AppHub` wrapper). The hub grid shows up to three cards across from the large breakpoint (`lg:grid-cols-3`), two from the small breakpoint (`sm:grid-cols-2`).
- The "How are you right now?" card is first, full width. Below it is "Your record", then the link and note, then the tool groups.

### Phone

- Everything stacks in one column. The hub grid shows one card per row.
- Chips wrap onto new lines. Links and chips use `min-h-11` (44px), the touch size in the project rules.

## Patterns

- **Hub card**: a bordered card with title, one line of text, and an optional time note. Used for every tool.
- **Chip group**: a row of single-choice buttons, with the chosen one shown as pressed. Used for feeling, strength and change.
- **Record card**: a bordered card with a heading and one or two plain lines. Used in "Your record".
- **Help panel**: a closed disclosure labelled "I need help now". Opened on demand, so it does not crowd the page.
- **Practice line**: small muted text under the content.

## Colour roles

- **Primary action**: the chosen chip and the filled button.
- **Muted text**: notes, times, and explanations.
- **Danger text**: save errors.
- **Surface**: cards and the help panel.
- Colour is never the only signal. The chosen chip is also announced with its pressed state.

## Type and spacing

- Page title is large and bold. Card headings are semibold. Notes are small and muted.
- Cards use the same padding and corner radius across the page.

## Interaction rules

- Destructive actions: none on this page.
- Progressive disclosure: the strength chips appear after a feeling; the action appears after a strength; the help panel stays closed until asked.
- Keyboard: every chip and link can be reached by keyboard and has a visible focus ring.
- Screen readers: the feeling and strength groups have labels. The save message is a polite status region, and errors use an alert region.
- Reduced motion: the timer text and the chips do not depend on motion.
- Exceptions to the project UI rules (`webui/AGENTS.md`): the page file is marked "Adopted design (design-lab, 2026-12-30)". It differs on purpose: the front page opens on the one-step feeling flow and the person's own record, instead of a list of links. The twenty tools stay below as a directory. The code gives this reason in its comment.
