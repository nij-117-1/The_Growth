# Exercise timers: design

## Layout

**Desktop (wide window):**

- A page capped at a medium-wide width, with the header across the top.
- From the large breakpoint up, two columns: a narrow routine picker on the left (vertical list, full width of its column), and the timer panel on the right.
- The timer panel is centred text with a large clock.

**Phone (narrow window):**

- The routine picker is a wrapped row of buttons above the timer panel.
- The clock stays large but smaller than on desktop.
- Main controls (Start, Reset, sound) are in a wrapped row and are at least 44 pixels tall.

## Patterns

- **Routine picker:** a group of toggle-style buttons. The selected one uses the primary style and marks itself as pressed.
- **Timer panel:** a card with centred content.
- **Round dots:** a row of short bars. Done rounds are filled with the primary colour; the current round has a ring; upcoming rounds are muted.
- **Disclosure:** "Moves in this routine" is a closed details element.
- **Save step:** a secondary-style button and a link, shown only when relevant.

## Colour roles

- **Primary action:** the Start, Pause, or Resume button (large size).
- **Selected routine:** the primary button style.
- **Secondary action:** Reset and the save button (secondary or outline).
- **Current move in the list:** bold text with a primary "now" tag.
- **Muted text:** the routine summaries, the round line, and safety notes.
- **Done rounds:** primary colour.

No raw colour codes are used. All colours come from theme tokens.

## Type and spacing

- Heading: large bold.
- Status line: large semibold.
- Clock: very large bold digits (larger on wide screens) with tabular digits, so they do not shift as they count.
- Body and helper text: small.
- Spacing uses the project's usual gaps.

## Interaction rules

- **Destructive actions:** none. Reset does not delete anything. Saved minutes cannot be removed from this screen.
- **Locking:** the routine picker is disabled while running, with a line explaining why.
- **Sound:** tones start only after a tap, because browsers need a user action before playing sound.
- **Keyboard and screen readers:** the status line is a live region; each routine button has a label and a pressed state; the sound switch has a label that says what it will do.
- **Reduced motion:** the disclosure arrow's rotation is switched off when reduced motion is set.
- **Screen on:** the screen is kept on while the timer runs, where the browser allows it.

## Exceptions to webui/AGENTS.md

This screen is marked "Adopted design" in its source. The differences from the project rules, as written in that comment, are:

- Routines sit in a side column on desktop, each with a one-line summary. On phones the routines wrap.
- Each work and rest phase shows the round row and the next move.
- The full move list is one tap away.
- The screen stays on while the timer runs.
- Saving shows progress and links to Body.

The project rules still apply to accessibility and to keeping input and data.
