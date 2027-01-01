# Money Practice Month: design

## Layout

**Desktop (1366 by 768 and wider).** The page title and the money tab bar sit at the top. The month statement is a side card on the right. The balances strip, the invented-person note and the step card fill the main column on the left.

**Phone.** One column. The balances strip stays as three small cards in a row. The month statement comes first in the reading order, then the step card with its choices as full-width buttons, then the footnote.

## Patterns and where they appear

- **Figure strip**: three balance cards in a row, at the top of the main column.
- **Statement list**: the side card, one line per choice, with a step name, a change and a running total.
- **Progress bars**: a row of short bars under the step count. Filled for finished steps, a lighter bar for the current step.
- **Choice list**: full-width buttons, the label on the left and the money effect on the right.
- **Status note**: the latest note under the progress bars.
- **End card**: the result text, the biggest spend, the save status and two buttons.
- **Tab bar**: the money links, shown in the header.

## Colour roles

- Primary accent: the progress bars for finished steps and the primary "Play again" button.
- Muted text: step labels, change text in the statement, and the money effect on each choice.
- Surface: cards and the note box use the muted surface.
- Error text: the failure message for saving.

Raw colour values are not used in this app's own code.

## Type and spacing

- Balance figures are large numbers with tabular alignment so they line up.
- Choice buttons are 44 pixels high at least; the text wraps rather than cutting off.
- Field and text sizes follow the shared page frame.

## Interaction rules

- Every choice shows its money effect before it is picked, so the person can compare choices.
- Focus moves to the new step heading after each choice or undo, so keyboard users keep their place.
- Undo is one step back at a time; play again clears everything.
- A late save result for a month that was undone or restarted is ignored, so it cannot overwrite the current month.
- Keyboard and screen reader: the choices are a labelled list of buttons; the latest note is a status line; the progress is a text line with the step count.
- Reduced motion: the progress bars do not animate.

## Exceptions to the project UI rules (webui/AGENTS.md)

- The page carries an "Adopted design" note (design-lab, 2026-12-30). Its stated differences:
  - The month is a statement that prints one line per choice beside the decision.
  - The three balances sit in a strip above the decision on every width.
  - Each choice shows its money effect before it is picked.
  - "Undo last choice" goes back one step.
  - The finished month names its biggest spend, shows whether it was saved to the activity log (with retry), and links to My budget.
- "Play again" and "Undo" do not ask for a confirm. Nothing is saved until the month ends, so nothing is lost by undoing.
