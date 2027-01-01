# Rhythm trainer: design

## Layout on desktop

- **Column**: one column, capped at 48 rem (the standard frame), centred.
- **Top to bottom**: back link, heading and blurb, the three-step strip across the full column, the Level and Speed choices side by side, the rhythm card, and the recent-scores card.
- **Rhythm card**: the 16-slot grid across the full card width, the status line, the score block, the pattern toggle, the action row, the tap pad (full width, 8 rem high), and two small notes.
- **Recent scores**: a card with up to seven bars. Each bar is 6 to 8 units wide and is scaled to the score.
- **Fit at 1366 by 768**: not measured. The whole tool is a single column, so the pad sits below the actions and may need scrolling on a short window.

## Layout on a phone

- **Column**: full width.
- **Step strip**: three equal columns; the text is small so the three fit.
- **Choices**: Level and Speed stack when they do not fit side by side.
- **Grid**: sixteen equal-width slots. Slots are narrow on small screens; the beat gap is a small extra margin every fourth slot.
- **Action row**: buttons wrap onto more lines.
- **Tap pad**: full width, so the thumb target is large.

## Patterns

- **Step strip**: three boxes in a row, in order. The active step has a primary border, a light primary background, and bold text. The other two are muted. The active step is marked with `aria-current`.
- **Segmented choice**: the shared `Choices` control for Level and Speed. Disabled while a try is running.
- **Rhythm grid**: sixteen cells in one row. Each cell shows a mark, a beat number, or a dot, with the number below. After a try, the marks replace the filled bars.
- **Key line**: a short list of the marks and their words, below the grid.
- **Score block**: a large number with "out of 100" beside it, and the missed claps in a full-width line.
- **Tap pad**: a large button. Dashed border and muted text before the try; solid primary border, accent background, and the tap count while tapping.
- **Recent scores**: one bar per score with its number above it, in an ordered list with a label.
- **Empty state**: the shared dashed panel with an icon, title, and example.
- **Alert**: destructive text with the alert role.

## Colour roles

- **Primary action**: "Tap it back" and "Tap it back again" (the filled button), and the selected Level or Speed chip.
- **Secondary action**: "Listen" (outline), "Move up to …" (outline), "New rhythm" and "Show pattern" (ghost).
- **Clap on time**: primary fill with a check mark.
- **Clap early or late**: accent fill with a primary border and an arrow. The arrow says which way, so colour is not the only signal.
- **Clap missed**: destructive border and tinted destructive background, with a cross mark.
- **Extra tap**: bold text with a plus sign.
- **Recent-score bars**: primary fill.
- **Warning or error**: destructive text for the alerts and the wireless note is muted, not destructive.
- **Muted text**: the pattern wording, the key, the hint under the pad, and the trend lines.

All colours are theme tokens.

## Type and spacing rules

- **Heading**: the shared heading.
- **Step strip text**: extra small on phones, small from the small breakpoint.
- **Score**: very large bold number, with tabular figures.
- **Grid marks**: bold, centred, in a 10-unit-high cell.
- **Buttons**: 44 pixels high (`h-11`) on all actions, and the Level and Speed chips at the shared minimum of 44 pixels. The tap pad is 8 rem high.
- **Spacing**: gaps of 2, 3, and 4 units in the cards.

## Interaction rules

- **Destructive actions**: none. "New rhythm", "Move up to", and "Tap it back again" do not delete anything and are not confirmed.
- **Busy state**: while a listen or a try runs, the level, speed, and pattern toggle are disabled, and the action row shows only "Stop". This stops a change in the middle of a try.
- **Tap timing**: the pad records the time at the press, corrected for the device's output delay. Taps during the count-in are not counted.
- **Keyboard**: the pad takes focus when the try starts. Space or Enter taps, with repeated presses ignored. The key-up event is cancelled so a held key does not tap twice. The Space hint appears in the text under the pad.
- **Assistive technology**: a click with no pointer or key event (a screen reader click) also counts as a tap, so assistive technology can take the test.
- **Screen readers**: the step strip uses `aria-current`; the status line and the score are status regions; the grid is hidden from assistive technology (`aria-hidden`), so the score sentence carries the result for screen readers.
- **Reduced motion**: the tool has no animation.
- **Focus**: every control shows a visible focus ring from the shared styles. The pad has a ring.

## Exceptions to the project UI rules (webui/AGENTS.md)

- **Adopted design**: the file header says "Adopted design (design-lab, 2026-12-30)". It differs on purpose, and the code gives these reasons:
  - A three-step strip above the grid.
  - After each try, every clap is marked on the grid: on time, early, late, missed, and extra taps.
  - The score comes with next actions: try again, new rhythm, and move up a level at 85 or more.
  - Recent scores are bars, not one line of text.
  - Sounds, levels, speeds, scoring, and saved results are unchanged.
- **The grid is hidden from assistive technology**: the grid is marked `aria-hidden`. The code gives no separate reason; the result sentence repeats the counts for screen readers, so the information is not lost.
