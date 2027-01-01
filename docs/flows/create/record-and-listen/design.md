# Record and listen: design

## Layout on desktop

- **Column**: one standard column, capped at 48 rem, centred.
- **Top to bottom**: back link, heading and blurb, the record card, the starting-note card, any alert, the compare card (when there are two or more takes), then the list of takes.
- **Record card**: the Record button and the elapsed time on one row; the level bar under them; the status line. The Record button is the only primary control on the screen.
- **Starting-note card**: from the medium breakpoint up, the heading and line sit on the left and the six note buttons on the right, on one row. Below that breakpoint they stack.
- **Compare card**: two audio controls side by side from the medium breakpoint up.
- **Takes list**: one card per take, full width.
- **Fit at 1366 by 768**: not measured. The list grows with each take, so it scrolls.

## Layout on a phone

- **Column**: full width.
- **Record button**: 48 pixels high, with the elapsed time beside it when recording.
- **Starting-note buttons**: wrap onto more lines, each 44 pixels high.
- **Compare**: the two takes stacked, each with its caption above.
- **Takes**: each card stacks its time, its audio control, and its Delete button.

## Patterns

- **Primary action**: one large Record or Stop button.
- **Level bar**: a thin horizontal bar that grows from the left with the sound; hidden when not recording.
- **Status line**: a status region under the record controls. It changes with the state and, when quiet, switches to the destructive colour.
- **Note buttons**: outlined buttons, each with a play icon and the note name.
- **Compare**: two captioned audio controls, in figure elements.
- **Take card**: a bordered card with the time (bold), the audio control, and a ghost Delete button.
- **Delete confirmation**: the same button, with a longer label that names the take. It is the house two-tap pattern.
- **Empty state**: a dashed bordered panel with two lines: the explanation and the example.
- **Alert**: destructive text with the alert role.

## Colour roles

- **Primary action**: Record and Stop (the same button, in its two states).
- **Level bar**: primary fill over a muted track, shown only while recording.
- **Secondary action**: the outlined note buttons.
- **Destructive action**: the Delete button's confirmation text is in the normal ghost style; the alerts for errors are in the destructive colour.
- **Quiet warning**: the status line in the destructive colour while no sound is heard.
- **Muted text**: the explanations, the captions, the empty example, and the storage note.

All colours are theme tokens.

## Type and spacing rules

- **Heading**: the shared heading.
- **Elapsed time**: large semibold with tabular figures, so the digits do not move.
- **Take time**: medium weight.
- **Buttons**: the Record button is 48 pixels high on phones and 44 pixels high from the small breakpoint; the note and Delete buttons are 44 pixels high.
- **Field text**: the audio controls take the full width of their card.
- **Spacing**: gaps of 2, 3, and 4 units in the cards.

## Interaction rules

- **Destructive actions**: Delete needs two presses. The first press changes the label to name the take and its time; the second press deletes it. Moving focus away cancels the question. This follows the house two-tap pattern.
- **Stop**: ends the take and keeps it. It is not confirmed, because it keeps the work rather than removing it.
- **Permission first**: the browser's microphone prompt is the first step; the screen shows "Waiting for the microphone…" until it is answered.
- **Limit**: a take stops by itself at three minutes, so a forgotten recording cannot run on.
- **Full list**: at twenty takes, Record is disabled and the status line says how to make room.
- **Keyboard**: every control is a native button or audio control, so Tab reaches each and Enter or Space presses it. The tool adds no shortcuts.
- **Screen readers**: the elapsed time is hidden from assistive technology while recording (the status line carries the state). Each audio control has a label with its time. The status line, quiet warning, and notices are status regions; the errors are alerts.
- **Reduced motion**: the level bar's movement is a direct change of width with no transition, so reduced motion needs no rule here.
- **Focus**: every control shows a visible focus ring from the shared styles.

## Exceptions to the project UI rules (webui/AGENTS.md)

- **Adopted design**: the file header says "Adopted design (design-lab, 2026-12-30)". It differs on purpose, and the code gives these reasons:
  - Record is the first and only large control, with a live level bar and timer, so a silent take is noticed early.
  - The first take and the latest sit side by side to compare.
  - The starting notes move to a compact row below, not above the action.
- **Elapsed time hidden from assistive technology**: the timer is marked `aria-hidden` while recording. The status line still announces recording. The code gives no separate reason.
