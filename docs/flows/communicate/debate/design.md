# Debate: design

## Layout

- Desktop: the shell shows the three steps; the set-up form sits on one side and the board, composer and notes on the other during a debate. The record sits below the form when no debate is open.
- Phone: one column. The steps stay at the top.
- The exact column split was read from the page's imports and components, not from a browser check. Not run at any width.

## Patterns

- Stepper: the three steps "Set up", "Argue", "Verdict" in the shell.
- Form: persona fields (selects with custom entries, a slider for intensity, and text inputs).
- Chat board: the statements from both sides, with the typed and AI origin shown per statement.
- Side panel: the notes on the last turn and the coach notes.
- Verdict card: the two scores, the winner, the strongest and weakest arguments, and the reasons.
- Record list: past judged debates (up to 10 listed).
- Side choice: a side selector in the form (`SideField.tsx`).

## Colour roles

- Primary action: the start and send buttons (`Button` default variant).
- Muted text: hints and notes, and the record's dates.
- Winner and score: the text colour of the verdict; the exact colour roles were not read.
- Colours are theme tokens in the code read, except where noted in the exceptions below.

## Type and spacing

- The form uses the shared form-section layout from the UI components.
- Fields and buttons use the shared 44-pixel touch size on phones through the shared communication layout (`communicate/layout.tsx`).

## Interaction rules

- Progressive disclosure: the record is shown only when no debate is open, so it does not compete with the active debate.
- Keyboard: the shared form controls and buttons.
- AI output: the statements are marked as typed or AI-generated, and the coach and judge results are AI output.
- Destructive actions: starting a new debate or clearing the session archives the verdict first, so a judged debate is not lost. The confirm wording was not read.
- Timing: the record is read after a short delay so a just-cleared debate can finish saving.

## Exceptions to the project UI rules (webui/AGENTS.md)

- None marked in the files read. The page has no "Adopted design" comment.
