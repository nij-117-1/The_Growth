# Text to Speech: design

## Layout

### Desktop (1366 by 768 and wider)

- The page is capped at a medium-wide width (`max-w-5xl`), centred.
- Two columns from `lg`: the text card on the left (flexible width) and the **Recent** card on the right (300px).
- The text box is at least 10rem tall and at most half the screen height, in the normal body font.
- The voice and speed selects sit side by side (a flexible voice select and an 8rem speed select) under the text box.
- The control bar at the foot of the text card is sticky to the bottom of the card, so **Read aloud** / **Pause** stays reachable while the list scrolls.

### Phone and tablet (below `lg`)

- One column: the text card first, then **Recent**.
- The voice and speed selects use a flexible column and a 6rem column on phones.
- The control bar wraps: **Pause** / **Resume** / **Read aloud** fills most of the row, with **Stop** and **Clear text** beside it.
- Touch targets are 44px (`h-11`) up to `lg`, then 32px (`lg:h-8`).
- The **Recent** replay buttons are 44px squares on phones (`h-11 w-11`) and 32px squares from `lg` up.
- The text box is 16px on phones (`text-base`) so iOS does not zoom on focus; from `md` up it is 14px.
- The control bar keeps clear of the bottom edge on phones with a safe-area padding.

## Patterns

- **Text area** with a live counter under it, and sample chips (outline buttons, small) shown only while the box is empty.
- **Selects:** two labelled selects (Voice, Speed).
- **Primary action:** one filled button that changes with the state: **Read aloud** (idle), **Pause** (speaking), **Resume** (paused). Beside it: **Stop** (outline, while speaking or paused) and **Clear text** (ghost).
- **Status line:** a polite live region under the controls, with the part number and the time estimate.
- **Follow list:** a bordered, scrollable list of passages; the current one has a primary ring and tint, and `aria-current="step"`.
- **History list:** cards with three lines of text, the voice and the date, and a replay button.
- **Alerts:** a destructive alert for errors (with **Try again** for a history load failure) and a neutral alert for the unsupported-browser notice.

## Colour roles

- **Primary action:** the one filled button (**Read aloud**, **Pause**, **Resume**).
- **Current passage:** a light primary tint and a primary ring in the follow list.
- **Destructive:** the **Clear recent speech** button while confirming (**Tap again**), and error alerts.
- **Muted text:** the counter, the notes, the voice note, the history metadata.
- **Surfaces:** the control bar uses the card colour with a slight transparency and blur.
- The counter turns to the destructive colour when the text is over the limit.

## Type and spacing

- The header title uses the large heading size from `sm` up.
- Text in the box is base size on phones and small from `md` up. Entries in the history list use the small size.
- Cards use the standard card spacing; the follow list rows have a small gap.

## Interaction rules

- **Destructive action:** clearing the history uses the two-press rule. The first press changes the button to **Tap again** and turns it red; the second press clears. The confirm expires after four seconds.
- **Clear text** has no confirm; the text is not saved anywhere, so nothing is lost for good that the person cannot retype.
- **Keyboard:** Ctrl+Enter (Cmd+Enter) reads aloud. The **Read aloud** button advertises the shortcut (`aria-keyshortcuts`). The counter's hint shows the shortcut on wider screens.
- **Pause** stops the voice and remembers the passage, because the browser's own pause is unreliable on phones (from a code comment).
- **Screen readers:** the status line is polite; error notices use `role="alert"` (the unsupported-browser notice is a plain alert without that role); passages in the follow list have `aria-current`; the replay buttons have names with the start of the text.
- **Reduced motion:** the follow list's transitions are off when the person prefers reduced motion.
- **Light and dark:** theme tokens; the control bar uses a card-coloured background.

## Exceptions to webui/AGENTS.md

- The code has an **Adopted design** comment (design-lab, 2026-12-30). It adds a **Following along** list of passages (tap to start there), an estimate of the time left, and sample texts in the empty box. These are intentional.
- The control bar uses a `bg-card/95` background with blur. This is a theme token with opacity, not a raw colour.

## Open questions

- Colour contrast in dark mode and the sticky bar over long text were not checked in a browser.
- Whether the **Tap again** confirm is noticed by a screen reader was not run; the aria-label changes with the state.
