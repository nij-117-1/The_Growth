# Sentence Patterns: design

## Layout

- **Desktop** (from `lg`): the shared explainer shell puts the form in a narrow column (about 380 px) on the left and the result on the right.
- **Phone** (below `lg`): one view at a time. The form (topic box, starters, button) is the first view. Once a pattern exists, a button labelled "View last result" (the shell's result label) opens the result view, which holds the pattern, the drill, and the examples, one under another. "Another pattern" returns to the form. The drill comes before the examples so the main action is near the top.
- Buttons are 44 px tall on phones (`h-11`) and 36 px from `md`.

## Patterns

- **Shared shell**: title, description, busy overlay with stop, and the result-or-form split, from the explainer shell used by other tools.
- **Starter row**: a legend and a wrapped row of small outline buttons.
- **Cards**: the pattern card, the drill card, and the examples card, each bordered with padding.
- **Text input**: one large input in the drill (`h-11`).
- **Feedback box**: a muted bordered box with the status line, the feedback, the accepted answer, and the next button.
- **Empty state**: a dashed card with a title, a description and an example.

## Colour roles

- **Primary action**: "Show pattern", "Check", "Next", "Finish", "Next pattern".
- **Outline action**: "Check my version", "Give me a different pattern", "Drill again", starter buttons.
- **Ghost action**: "Show answer".
- **Correct**: plain status text ("Correct.").
- **Wrong**: the "not one of the listed answers" line is plain text; the AI verdict is plain text too. The reveal line is plain.
- **Error**: destructive text in the alert.
- **Muted text**: readings, notes, the footnote, and the AI line in the final card.

## Type and spacing

- Pattern: large (`text-2xl`, semibold) with the language attribute.
- Cue and example sentences: large text (`text-lg`).
- Accepted answer: large text (`text-lg`).
- Spacing: `space-y-4` between cards; `space-y-2` inside the drill.

## Interaction rules

- No confirm for "Give me a different pattern" or "Next pattern": both are generated content, and the previous one is replaced.
- Answers are final for each cue: after a check, the input is read-only.
- Keyboard: every control is reachable; the drill input has a label; the "Next" button takes focus when the feedback appears.
- Status lines use `role="status"`; errors use `role="alert"`.
- Ideas for the topic are one tap away through the starters.
- Reduced motion: the page has no motion of its own.

## Exceptions to the project UI rules (`webui/AGENTS.md`)

- The file is marked "Adopted design (design-lab, 2026-12-30)". The comment says it differs on purpose: one-tap starter topics run a drill at once (the blank box is no longer the first hurdle); the drill comes before the examples on the result, so the main action is near the top on phones; a finished drill offers the next pattern; the loading text names the language. Reason given in the code comment.
- The starters are shown only before a pattern exists. Reason: not stated in the code.
