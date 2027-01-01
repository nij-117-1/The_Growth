# Signal Desk: design

## Layout on desktop

- The page is a centred column, at most 6xl wide.
- Header: the title and description on the left, and the "Back to Codebreaker" link on the right.
- Start view: two columns from the large breakpoint. Left (3 parts): the level card and the example. Right (2 parts): the record panel.
- Desk view: the slip row across the top. Below it, two columns from the large breakpoint: the message card (3 parts) and the test bench (2 parts).
- Review view: the score card across the full width. The eight messages in two columns from the large breakpoint. The record panel below.

## Layout on a phone

- One column throughout. In the desk, the slip row becomes four columns; the message card comes before the test bench.
- The verdict buttons sit side by side, each full half-width, at 56px tall.
- The "Mark the set" button and the status line sit on one row that wraps.
- Touch targets: slips and level cards are at least 56px tall (`min-h-14`). Buttons are 44px (`h-11`), and the verdict buttons are 56px (`h-14`). The start button is 48px (`h-12`) and full width.

## Patterns

- **Slip row**: eight numbered buttons, each with its verdict. A coded verdict is filled in the inverse colour (foreground on background). A clean verdict is muted. An open slip is dashed.
- **Message card**: a dashed box with the message in monospace. Large text from the small breakpoint up.
- **Verdict pair**: two buttons, "Clean" and "Coded", with the pressed state shown.
- **Test bench**: a card with a group of toggle buttons. One test at a time. A shift slider when the "Shift back" test is chosen.
- **Review list**: an ordered list of disclosures. Wrong answers are open and have a destructive border.
- **Tally grid**: four small counts in a grid. The label sits above the number.
- **Chart**: the latest sets as a small bar chart. Bars are decorative (hidden from screen readers) and each has a hidden text summary.
- **Disclosure**: the example, each review message, and the record's "Caught by code" list use native elements where used as disclosures.
- **Confirm**: a destructive button that names the count, with a "Keep this set" button beside it. This is the confirm for discarding judged work.
- **Dialog**: none.
- **Tab**: none.

## Colour roles

- **Primary action**: "New set of 8", "Mark the set", and the next-set buttons.
- **Chosen and pressed**: a pressed verdict uses the secondary fill. A chosen level card uses the muted fill with a foreground border.
- **Coded slip**: the inverse fill (foreground on background).
- **Clean slip**: the muted fill.
- **Open slip**: the background fill with a dashed border.
- **Wrong review item**: a destructive border.
- **Chart bars**: the primary colour.
- **Muted text**: descriptions, notes, and the footer.
- **Destructive confirm**: the destructive button with the count in its label.
- **Focus ring**: the ring token on every slip, card link, button, and field.

No raw colour codes are used in this app's components.

## Type and spacing rules the code relies on

- Page title: bold, 2xl, tight tracking.
- Message text: monospace, base on phones and large from the small breakpoint up, with relaxed line height.
- Review heading: bold, 2xl.
- Tally numbers: semibold, 2xl, tabular numbers.
- Labels and notes: small or extra small.
- Spacing: 2 to 4 units between blocks.

## Interaction rules

- **Keys**: 1 judges clean and 2 judges coded, while focus is inside the desk. They are ignored when a modifier key is held or a key repeats. They do not fire from elsewhere on the page.
- **Focus movement**: after a new set, the first open slip takes focus. After marking, the review heading takes focus. The focused element is scrolled into view.
- **Auto-advance**: after each judgement, the next open slip is opened. The person does not need to press anything to move on.
- **Confirm before discarding**: replacing a set with judgements needs a confirm that names the count. A set with no judgements is replaced at once.
- **No timer**: nothing counts down.
- **Keyboard and screen reader**:
  - The slip row is a named navigation. The open slip has `aria-current`.
  - The verdict buttons are marked pressed when chosen, and show their key.
  - The test result is in a live region.
  - The status line and alerts use the status and alert roles.
  - Icons are hidden from screen readers and sit beside text labels.
- **Reduced motion**: the spinner does not spin when reduced motion is set.

## Exceptions to the project UI rules (`webui/AGENTS.md`)

- The desk is an analyst's layout: a row of eight slips above a message card and a test bench, instead of a single question card. The code marks this as an adopted design: "an analyst's desk, with a row of eight message slips (filled when flagged), a test bench beside the message, level cards instead of a select, 1 and 2 as keys while focus is on the desk, and a small bar chart of the latest sets" (`SignalDesk.tsx`, header comment, design-lab, 2026-12-30).
- The level is chosen with cards, not a select. Same reason as above.
- Keys 1 and 2 give a shortcut to the two verdicts. The buttons still exist and are labelled with their keys.
- The record uses a small bar chart as well as the text. Same reason as above.
- Discarding judged work uses a confirm that names the count, with a "Keep this set" button, rather than a two-tap button. This matches the rule for destructive actions.
