# Riddles: design

## Layout on desktop

- The page is a centred column. At most 3xl wide with no record, and at most 6xl wide once there is a record.
- Header: the title on the left, and the session bar and draft status on the right.
- With a record: two columns from the large breakpoint. The riddle on the left (flexible), the record on the right (20rem).
- The riddle card has the riddle text large, with the answer box and its buttons below.
- The settings sit in a disclosure at the bottom of the riddle view.

## Layout on a phone

- One column. The record comes after the riddle.
- The riddle text keeps a comfortable reading width. The solution and the next actions stack.
- The level button and the next-riddle button stack, full width.
- Touch targets: buttons are 44px tall (`h-11`). The main "Check answer" button is 48px (`h-12`).

## Patterns

- **Card**: the start card, the riddle card, the record panel, and the example card.
- **Example card**: a dashed border, marking it as not part of the person's own riddles.
- **Disclosure**: the settings, the "Show the answer" for the example, "All your guesses", and "Past riddles".
- **List**: the history rows.
- **Stat row**: three small counts in a row (Played, Solved, First try).
- **Form**: the settings form and the answer box.
- **Status bar**: the progress line while a request runs, with a stop button.
- **Dialog**: none.
- **Tab**: none.

## Colour roles

- **Primary action**: "Give me a riddle" and "New riddle", "Check answer".
- **Correct and success**: the solved line and the solution box, using the success token.
- **Wrong**: the "Not quite" line, using the destructive token.
- **Muted text**: notes, counts, and row captions.
- **Destructive confirm**: "Tap again to reveal" and "Tap again to delete …" use the destructive style.
- **Focus ring**: the ring token on every button and field.

No raw colour codes are used in this app's components. Success colours use the project's success token (`--success`, `webui/src/app/globals.css`).

## Type and spacing rules the code relies on

- Page title: bold, xl on phones and 2xl from the small breakpoint up.
- The riddle text: large, with relaxed line height. It is the largest text on the page.
- Labels: semibold, small.
- Counts: extra large, bold, tabular numbers.
- Spacing: 3 to 4 units between blocks.

## Interaction rules

- **Two-tap give-up**: "Give up" changes to "Tap again to reveal" on the first tap.
- **Two-tap clear**: "Clear history" changes to "Tap again to delete {n} riddle(s)" on the first tap.
- **Confirm on new riddle**: none. Writing a new riddle archives the open one, so nothing is lost.
- **Progressive disclosure**: the settings, the guesses, the history, and the example answer are closed until opened.
- **Keyboard and screen reader**:
  - Enter in the answer box checks the answer.
  - A status line announces the verdict.
  - The riddle's heading is hidden text.
  - Errors use the alert role.
  - The loading placeholder has a label.
- **Phone scroll**: on phones, each new verdict, hint, or solution is brought into view.
- **Reduced motion**: the spinner uses the motion-safe variant.

## Exceptions to the project UI rules (`webui/AGENTS.md`)

- The page has no session list landing and no form-and-result split. The code marks this as an adopted design: "no session list or ExplainerPageShell (opens straight on the last session), one focused riddle column with a session record beside it, level chips instead of a select, large riddle text, Enter checks the answer" (`RiddlePage.tsx`, header comment, design-lab, 2026-12-30).
- The level is chosen with chips, not a select. Same reason as above.
- Enter checks the answer (one key) without a button press. The rule in `AGENTS.md` asks for explicit buttons; the button still exists.
- "Give up" is a two-tap action with no confirm dialog. The label changes on the first tap, which is the house two-tap pattern.
