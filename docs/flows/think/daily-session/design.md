# Daily session: design

## Layout on desktop

- The page is a centred column, at most 5xl wide.
- Header: the title and the time line.
- Two columns from the large breakpoint:
  - Left (wide): the three steps, in a vertical trail with a line linking the markers.
  - Right (20rem): the 14-day record, then the check-in card.
- The current step card spans the full left column, with its main button full width on phones and auto width from the small breakpoint up.

## Layout on a phone

- One column. The steps come first, then the record and the check-in card.
- The step markers sit on the left of each row. Each row is a full-width link when it is not current.
- The main button on the current step is full width.
- Touch targets: step rows and links are at least 44px tall; choice pills are 44px tall (`min-h-11`).

## Patterns

- **Trail**: the three steps as numbered markers joined by a line. Each marker shows a tick when done, a dash when clear, and the number otherwise. The current step has a ring.
- **Card**: the current step, the record, and the check-in card.
- **Row link**: the non-current steps.
- **Disclosure**: "Pick a different one" (native, closed until opened).
- **Calendar grid**: a seven-column grid of 14 day squares, each with the day number. Not a table.
- **Legend**: two small squares with labels under the grid.
- **Alert**: the history-unreadable alert.
- **Dialog**: none.
- **Tab**: none.

## Colour roles

- **Primary action**: the "Start" button on the current step, and the current step's border.
- **Done**: the primary fill on the step marker and the tick.
- **Clear**: the marker with a dash, in the border tone.
- **To do**: the muted number on the marker.
- **Day levels**: no practice uses the background tone and muted text; some practice uses a light primary tint; memory and thinking uses the full primary fill with primary-foreground text.
- **Today**: a ring on the day square.
- **Alert**: a destructive border and text.
- **Focus ring**: the ring token with an offset on every link.

No raw colour codes are used in this app's components.

## Type and spacing rules the code relies on

- Page title: bold, 2xl.
- Step titles: medium weight. Current step title: semibold, xl.
- Step detail: small, with the main line in medium weight.
- Day squares: extra small text.
- Spacing: 3 to 6 units between blocks.

## Interaction rules

- **Read-only**: nothing on this page is saved or deleted, so no confirm is needed.
- **One primary action**: the current step has one main button. Other choices are in a disclosure, so the main action stays first.
- **Keyboard and screen reader**:
  - The steps are an ordered list with the current step marked "step".
  - The day squares have a text label that includes the full date and level. The visible number is hidden from screen readers.
  - The alert is a status-style line, with a link to retry.
- **Reduced motion**: the disclosure's arrow turns with the motion-safe variant only.
- **Focus**: links show a visible focus ring with an offset.

## Exceptions to the project UI rules (`webui/AGENTS.md`)

- The page is a trail of three steps with only the current step open, not a list of equal cards. The code marks this as a design choice: "the three steps are a trail with only the current one opened up, the one primary button sits inside it, and a 14-day record sits beside it" (`DailySession.tsx`, header comment, design-lab, 2026-12-30).
- The record is beside the steps on desktop, not below them. Same reason as above.
