# Brain check-in: design

## Layout

**Desktop**
- One centred column, about 672px wide (`max-w-2xl`), with the header on top.
- The results sit below the start section: latest scores in a two-column grid of four boxes, then the history and the rules.
- The four parts use the same card as the start section, so the page keeps one column during a run.

**Phone**
- One column, full width. Results boxes stack to one column.
- Buttons are full width and 44px tall. From the small breakpoint they are auto width.
- The speed part's answer group (nine number buttons) is a three-by-three grid.

## Patterns

- **Primary card**: the start section and each part sit in a bordered card with a heading.
- **Stepper**: "Part 1 of 4" headings and "Step" counters make the order clear.
- **Trend bars**: a small row of bars, one per recent check-in, with a caption and a hidden text version for screen readers.
- **Key grid**: the symbol-to-number table in the speed part.
- **Example panel**: a small grid of labelled made-up values, marked as not the person's data.
- **Collapsible rules**: "How the check-in works" is a native details element.
- **Dialog**: the delete confirmation.

## Colour roles

- Primary action: "Start a new check-in", "Show the words", "Start the timed run" (filled primary buttons).
- Success: the saved message uses the primary tint and border.
- Error: the save-failed message and the delete error use the destructive colour.
- Muted text: descriptions, skip notes and the disclaimer.
- Trend bars: primary at about 70% strength.

## Type and spacing

- Headings: bold, with the part name in the heading.
- Large text for the flashing items (about 36px) and for the timed run's symbols.
- Numbers use tabular figures in the results.
- Spacing: 16px between blocks on phones, 24px on desktop.

## Interaction rules

- Stopping a run needs two taps ("Tap again to stop. Nothing is saved.") so a stray tap does not lose a run. The second tap is a reset of the run, not a delete.
- Deleting history needs a dialog that names the count.
- The speed part listens for the keys 1 to 9 and ignores repeated presses and keys with Ctrl, Cmd or Alt.
- Keyboard: every button is reachable; the typing parts focus their input on mount.
- Screen readers: the flash text is a live status region; the timer has `role="timer"`; the answer group has a label; the puzzle question is a heading.
- Reduced motion: the flashing uses timers, not animations. Nothing moves on its own except the timers.

## Differences from the project UI rules (`webui/AGENTS.md`)

- The page says it was designed in design-lab (2026-12-30). Its own comment lists the differences on purpose: it opens on the baseline, the rules are collapsed, and the example is labelled as made-up.
- The project rules ask for an undo or a confirm on destructive actions. Stop uses a two-tap confirm and Delete history uses a dialog, so both follow the rule. No other exception was found.
- The number buttons in the speed part are 48px tall (`h-12`), above the 44px minimum.
