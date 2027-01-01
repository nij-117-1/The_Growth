# Guess Game: design

## Layout

Desktop
- Settings view: a narrow column (about 2xl) with the steps card and the settings form under it.
- Game view: a wide column (about 6xl). The board is the main area, with the log and the clue; the control row sits at the bottom of the board, with the mode switch, the input, and the helper buttons.

Phone
- The settings stack: category, difficulty, theme disclosure, then "Start game" at full width.
- The board stacks: outcome, progress, clue and log, starter questions, then the control row.
- The starter questions and mode buttons wrap or scroll sideways; buttons are at least 44 pixels tall on phones (`min-h-11`).

## Patterns

- **Steps card**: the three "how to play" steps in a numbered list, with an example card ("Example").
- **Settings form**: two choice groups (category and difficulty), a disclosure for the optional theme, and a submit button.
- **Board** (`GuessGameBoard.tsx`): an outcome line, a progress line, a clue list, and the log. The log is an ordered list with the assistant and the learner turns.
- **Starter questions**: a short list of buttons, each a question the learner has not asked yet.
- **Mode switch**: a two-part group labelled "What to send" with the two modes.
- **Helper buttons**: ghost buttons for "Hint", "Coach me", and "Give up" (two-tap).
- **Two-tap buttons**: "Start a new game" (replace) and "Give up" (end).

Where each appears
- Steps card and example: settings view only.
- Starter questions: game view, above the control row.
- Two-tap: replace (settings view) and give up (control row).

## Colour roles

- **Primary action**: the filled primary button ("Start game", "Send").
- **Helper action**: ghost buttons ("Hint", "Coach me").
- **Muted text**: notes ("Asking is free. Enter sends the question.", "AI-generated: the clues and replies come from an AI model and can be wrong."), the steps card, and the progress line.
- **Error**: the destructive text colour in a role "alert" box.
- The colour of the selected mode, and of the "Solved!" heading, were not checked in the read.

## Type and spacing

- Title: about 20px on phones, 24px from the small breakpoint.
- Field text: 16px on touch sizes (the Think layout sets this).
- Notes: 12px (`text-xs`).
- Spacing: 4 units between sections; 2 units between the helper buttons.

## Interaction rules

- **Confirm or undo**: "Give up" needs a second tap ("Tap again to end the game"). Replacing a game needs a second tap ("Tap again to replace this game"). A question or guess cannot be undone once sent.
- **Costs shown before the action**: the helper note under the input says whether the send uses a try ("This uses one of your tries. Enter sends the guess.") or is free ("Asking is free. Enter sends the question."). The mode buttons say "free" or "uses a try".
- **Progressive disclosure**: the theme field is in a disclosure.
- **Keyboard**: Enter sends the text in the input. The input has an `enterKeyHint` of "send".
- **Screen readers**: the board's working status uses `role="status"`; errors use `role="alert"`; the mode group and input have labels.
- **Reduced motion**: not checked.
- **AI label**: the progress line says the clues and replies come from an AI model and can be wrong.

## Exceptions to webui/AGENTS.md

- The board shows the answer reveal as a plain text outcome, not as a card. This is a short result, so AGENTS.md allows prose.
- Layout at phone widths, contrast, and keyboard behaviour were not run in a browser.
