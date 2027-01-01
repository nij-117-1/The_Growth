# Puzzles: flow

## Order of pages

1. `/think/puzzle`: the only page. It shows one of two views:
   - **Level board** (no open puzzle, or "New puzzle" pressed): the person writes a theme (optional) and picks a level.
   - **Open puzzle** (once a puzzle exists and the board is not showing): the puzzle, the answer, and the side panel.
2. Below either view: the history list.
3. A fixed bar at the bottom of the screen shows while a request is running, or after "Stop waiting".

Branches:

- No puzzle yet: the board shows the warm-up puzzle below it.
- "Back to your open puzzle": returns to the open view without a change.
- A generate request fails: the alert sits above the board. The form is kept.
- A reply arrives for an older round: it is dropped, not shown on the current one.
- Stop waiting: the requests are cancelled in the browser. The server may still finish, but nothing is applied.
- The solution cannot be opened (the sealed token is no longer valid): the message "This puzzle can no longer be checked. Generate a new puzzle to keep going." shows.

---

## Page: Puzzle Generator

**Identity**

- Route: `/think/puzzle`.
- Source: `webui/src/app/(authenticated)/think/puzzle/page.tsx`, with `webui/src/features/practice/puzzle/components/pages/PuzzlePage.tsx`.
- Route group: `(authenticated)` is removed. The URL is `/think/puzzle`.
- Server component for the route; `PuzzlePage` is a client component.

**Purpose**

- Write one puzzle at a chosen level, check the person's answer, and give hints or the solution on request.

**Layout regions**

1. Header: title, a short line (level board only), the session bar, "New puzzle" (open view only), and the draft status.
2. Main area: the level board, or the open puzzle with its side panel on wide screens.
3. History: the trail and a disclosure listing past puzzles.
4. Wait bar: a sticky bar at the bottom while a request runs, or after "Stop waiting".

**On-screen text**

Source: `webui/src/features/practice/puzzle/components/pages/PuzzlePage.tsx` unless noted.

- Page title: "Puzzle Generator".
- Level board line (under the title): "One puzzle, your own logic, hints only if you want them."
- New puzzle button (open view): "New puzzle".
- Back button (level board with an open puzzle): "Back to your open puzzle".
- Wait bar texts:
  - While writing: "Crafting the puzzle…".
  - While checking: "Checking your answer…".
  - While finding a hint: "Finding a hint…".
  - While opening the solution: "Opening the solution…".
  - Stop button: "Stop waiting". Dismiss button (after stop): "Dismiss".
  - After stop: "Stopped waiting. The server may still finish, and nothing new is shown."
- Draft status controls: from `features/learning/explainer/components/DraftStatus.tsx`.

Level board (`features/practice/puzzle/components/board/LevelBoard.tsx`):

- Theme box label: "Theme (optional)". Placeholder: "e.g. Ancient Egypt, space travel". Hint: "Leave blank for a surprise."
- Heading of the level group: "Pick a level to start".
- Level names: "Novice", "Intermediate", "Expert", "Genius". Level blurbs: "One idea to spot. A warm-up.", "A few steps of reasoning.", "Traps and longer chains.", "Bring a pencil and patience."
- Tag on the suggested level: "Suggested".
- Under each level, the record: "{solved} of {total} solved", "Not tried yet", or "Writing…" while that level is being written.
- Button: "Surprise me with any level".
- Disclosure title: "More options", followed by the current choices in small text. Inside: "Puzzle Type" (choices "Random", "Riddle", "Logic Grid", "Sequence", "Wordplay", "Cipher", with a custom placeholder "e.g. Crossword, Nonogram, Riddle in rhyme") and "Thinking skill" (choices "Random", "Verbal", "Mathematical", "Spatial", "Lateral", with a custom placeholder "e.g. Memory, Pattern recognition").
- Footer: "AI writes and checks each puzzle. Your theme, choices and answers are sent to your AI model."

Warm-up (`features/practice/puzzle/components/board/WarmUp.tsx`):

- Label: "Never tried one? Warm up with this " followed by "(written by us, not AI)".
- Puzzle: "Mina is older than Tom. Raj is younger than Tom. Lea is older than Mina. Who is the second oldest?"
- Disclosure: "Check your answer". Inside: "Mina." then "From oldest to youngest: Lea, Mina, Tom, Raj. The trick is to order everyone before answering."

Open puzzle (`features/practice/puzzle/components/results/PuzzleResult.tsx`):

- Hidden heading: "Your puzzle".
- Badge: "AI-generated". Then the puzzle type, thinking skill, and level as small tags.
- Hidden status lines: "Attempt {n}: correct." or "Attempt {n}: not quite." and "Hint {n} ready."
- Verdict line: "Correct" or "Not quite", then the person's answer in quotation marks.
- Distance line (wrong answers only): "About {n}% of the way there."
- Hint area heading: "Look at it another way".
- Solution heading: "Solution". Insight label: "The insight:".
- Solution button: "See the explanation", or "Opening solution…" while it runs.
- Next puzzle button: "Next puzzle", or "Writing the next one…" while it runs.
- Answer box placeholder: "Type your answer…" (first attempt) or "Try a different answer…" (later).
- Keyboard hint (large screens): "Ctrl+Enter (Cmd+Enter on Mac) to check."
- Check button: "Check answer", or "Checking answer…" while it runs.
- Disclosure: "All your guesses ({n})". Inside each guess: "Correct" or "Not quite".
- Help panel (aside, label "Help and working out"): "Hints come one at a time and never give the answer. A clean solve uses none."
- Hint button: "Get a hint", "Finding a hint…" while it runs, or "Another hint" after the first.
- Scratchpad label: "Scratchpad". Placeholder: "Work it out here…". Note: "Saved with this puzzle. Not sent to the AI."
- Give-up button: "Give up and show the answer". After the first tap: "Tap again to show the answer". While it runs: "Opening solution…".

History (`features/practice/puzzle/components/results/PuzzleHistory.tsx`):

- Label of the trail: "Your trail". Trail list label: "Latest puzzles, oldest first".
- Disclosure title: "Your puzzles · {solved} of {total} solved".
- Per row: "Open again" for finished rounds, "Continue this puzzle" for the open round.
- Outcome labels: "Clean solve", "Solved", "Solution revealed", "Not solved yet".

**States**

- Empty (no rounds yet): the level board with the warm-up below it. Level records say "Not tried yet".
- Loading (writing a puzzle): the chosen level shows "Writing…". The wait bar shows "Crafting the puzzle…". The board stays visible.
- Loading (checking, hinting, or opening the solution): the wait bar names the step. The open puzzle and the answer stay on screen.
- Error (writing fails): the alert sits above the board. The form values are kept.
- Error (checking, hinting, or reveal fails): the alert is shown in the answer or hint area. The typed answer is kept.
- Success (puzzle written): the open view, with the new puzzle at the top and the history below.
- Success (check): a verdict line, the attempt is added to "All your guesses", and the answer box clears.
- Success (reveal): "Solution" shows, with the insight. The round is marked as given up when it was not solved.

**Actions**

- Level button (for example "Novice"): writes a puzzle at that level. Archives the open round first.
- "Surprise me with any level": writes a puzzle at a random level.
- Enter in the theme box: submits the board form and writes a puzzle at the suggested level. The board has no separate button for this.
- "Check answer" or Ctrl+Enter: checks the answer. Ignored when the answer is empty.
- "Get a hint": asks for one hint. Hints are kept in order.
- "Give up and show the answer": two taps. The first tap changes the label. The second tap shows the solution.
- "Next puzzle": writes a new puzzle at the level the person picks or the suggested level.
- Draft status control (reset, with a confirm): archives the open round, clears it, and resets the form. "New puzzle" does the same archive and clear without the draft control.
- Past round "Open again" / "Continue this puzzle": brings it back as the open round. The open round moves to the history.

Level suggestion rule (for the "Suggested" tag and the Enter key in the theme box): one step up after a clean solve of the last finished round, one step down after opening its solution, same level otherwise. Before any round is finished, the suggestion is "intermediate".

**Data on this page**

- The form values, the open round, and the history. See `data.md`.
