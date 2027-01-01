# The Edge: design

## Layout on desktop

- A two-column page: "Your lines" in a side column (the app's FeaturePage aside), and the main panel with the current bar beside it. The line list sits in the side column.
- The main panel stacks: the bar heading and the change, the rules, the call buttons, and the all-levels list. After a call, the attempt panel takes the same space.
- The result panel shows the checks in a list, then the drill, then "Your calls on this line".

## Layout on a phone

- The line switcher is a row of pill buttons at the top (each at least 44 px tall). The side column is hidden.
- The call buttons sit in a row; the attempt's Send it button is full width.
- The answer field is a text area of eight rows.

## Patterns

- **List with selection**: lines as buttons with a pressed state (`aria-pressed`).
- **Form**: the add-line field and button.
- **Clock**: a running m:ss display.
- **Checks list**: each check with an icon and a note.
- **Collapsible**: the all-levels list and the drill.
- **Two-tap confirm**: remove line, and stop.
- **Empty state**: starter buttons and an explanation list.

## Colour roles

- **Primary action**: Yes, I will; Send it; Add line.
- **Secondary action**: Probably not; Check this part.
- **Destructive**: the remove and stop buttons after the first tap (muted, then destructive).
- **Met / not met**: the check icons (a tick and a cross). Text carries the meaning too ("Met", "Not met").
- **Warning**: the time-up line.
- **Muted text**: notes, the judge disclaimer, and the sending note.

## Type and spacing

- Bar heading: bold; the change line is semibold.
- The task is set in a bordered box, labelled "Task, written by AI".
- The clock is a tabular number that does not move as it counts.

## Interaction rules

- **Destructive actions**: removing a line and stopping a bar both need two taps. The removal confirm names the line and says it deletes its history.
- **Undo**: none. A sent answer is locked; you can judge it again, but not change the task.
- **Progressive disclosure**: the all-levels list and the drill are collapsed until opened.
- **Keyboard**: buttons and the text area work normally; the answer field is focused when the attempt starts.
- **Screen readers**: the clock has a label; the checks use labelled icons and text; the calls summary is a labelled section. The judge note reads that AI checks "can be wrong".
- **Reduced motion**: the clock updates every half second without animation.

## Exceptions to webui/AGENTS.md

- Stop counts as a miss in the result. No reason is written in the code beyond the behaviour itself.
- The clock is enforced by the server, with a five-second grace for the round trip. The reason is stated in the code.
- Open question: `webui/AGENTS.md` was not compared line by line.
