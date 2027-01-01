# Puzzles: requirements

Status meanings: Built (in the code), Partial (in the code with a known gap), Not built, Unknown (not confirmed in the code).

## Functional

- **PUZZLES-FR-01**: The person can write a puzzle at a chosen level, or at a random level.
  - Status: Built.
  - Acceptance check: press "Novice" on the level board; the open view shows a puzzle with the badge "AI-generated" and a tag "Novice".
  - Source: `PuzzlePage.tsx`; `LevelBoard.tsx`; `actions/index.ts` (`generatePuzzleAction`).
- **PUZZLES-FR-02**: The theme is optional; an empty theme lets the puzzle come from any theme.
  - Status: Built.
  - Acceptance check: leave "Theme (optional)" empty and press a level; a puzzle is written.
  - Source: `LevelBoard.tsx`; `actions/index.ts` (the "Not chosen" text).
- **PUZZLES-FR-03**: The person can check an answer, and the AI gives a verdict, feedback, and a prompt.
  - Status: Built.
  - Acceptance check: type an answer and press "Check answer"; the verdict line reads "Correct" or "Not quite" with the answer in quotation marks.
  - Source: `PuzzleResult.tsx`; `actions/index.ts` (`evaluatePuzzleAction`).
- **PUZZLES-FR-04**: A hint is given only on request, one at a time, and never the answer.
  - Status: Built.
  - Acceptance check: press "Get a hint" twice; two hints appear under "Look at it another way"; the prompt for the model says not to reveal the solution.
  - Source: `PuzzleResult.tsx`; `actions/index.ts` (`puzzleHintAction`); `lib/prompts.ts`.
- **PUZZLES-FR-05**: The hint after a wrong answer comes from the check; after a correct answer there is no hint.
  - Status: Built.
  - Acceptance check: a correct answer leaves the hint field empty in the saved attempt.
  - Source: `actions/index.ts` (`hint_redirection: output.is_correct ? null : ...`).
- **PUZZLES-FR-06**: The solution can be shown only by a two-tap confirmation.
  - Status: Built.
  - Acceptance check: press "Give up and show the answer" once; the label reads "Tap again to show the answer"; press again; the solution shows.
  - Source: `PuzzleResult.tsx`.
- **PUZZLES-FR-07**: Opening the solution before a correct answer marks the round as given up.
  - Status: Built.
  - Acceptance check: reveal before solving; the history row reads "Solution revealed".
  - Source: `PuzzlePage.tsx` (`reveal` success); `lib/progress.ts` (`outcomeOf`).
- **PUZZLES-FR-08**: The solution is kept sealed on the server, and the browser never holds it in readable form.
  - Status: Built.
  - Acceptance check: inspect the saved round; the field `sealed_solution` holds an encrypted value, not the answer.
  - Source: `lib/seal.ts`; `types/index.ts` (comment on `sealed_solution`).
- **PUZZLES-FR-09**: A past round can be reopened; the open round is not lost.
  - Status: Built.
  - Acceptance check: open a past round with "Open again"; the previous open round appears in the history.
  - Source: `PuzzlePage.tsx` (`handleResume`); `PuzzleHistory.tsx`.
- **PUZZLES-FR-10**: The level suggestion follows the last finished round.
  - Status: Built.
  - Acceptance check: a clean solve on "Intermediate" suggests "Expert" for the next puzzle; an opened solution suggests "Novice".
  - Source: `lib/progress.ts` (`suggestedLevel`).
- **PUZZLES-FR-11**: A late reply for an older round is not shown on the current round.
  - Status: Built.
  - Acceptance check: start a check, then start a new puzzle before the check returns; the old verdict does not appear on the new puzzle.
  - Source: `PuzzlePage.tsx` (round id checks in the request handlers).
- **PUZZLES-FR-12**: The person can stop waiting for a request.
  - Status: Built.
  - Acceptance check: press "Stop waiting" while the wait bar shows; the bar reads "Stopped waiting. The server may still finish, and nothing new is shown.".
  - Source: `PuzzlePage.tsx` (`stopWaiting`).
- **PUZZLES-FR-13**: The scratchpad is saved with the puzzle and is not sent to the model.
  - Status: Built.
  - Acceptance check: type a note; reload; the note is still there; the model calls do not include it.
  - Source: `PuzzleResult.tsx`; `types/index.ts` (`notes`).
- **PUZZLES-FR-14**: A fixed warm-up puzzle is shown when there is no history.
  - Status: Built.
  - Acceptance check: with no rounds, the level board shows "Never tried one?" and the warm-up puzzle.
  - Source: `PuzzlePage.tsx`; `components/board/WarmUp.tsx`.
- **PUZZLES-FR-15**: Sessions let the person keep several named copies of a puzzle workspace.
  - Status: Built (in the page wrapper). Full behaviour of sessions is documented with the sessions feature.
  - Acceptance check: the session bar appears in the header.
  - Source: `PuzzlePage.tsx` (`SessionBar`); `think/puzzle/page.tsx` (`ToolSessions`).

## Non-functional

- **PUZZLES-NFR-01**: The AI call runs on the server with the signed-in person's own AI settings.
  - Status: Built.
  - Acceptance check: the actions call `getLlmForCurrentUser` and not the browser.
  - Source: `actions/index.ts`; `features/ai/lib/llm.ts`.
- **PUZZLES-NFR-02**: The person is told that their theme, choices, and answers are sent to the AI model.
  - Status: Built.
  - Acceptance check: the footer "AI writes and checks each puzzle. Your theme, choices and answers are sent to your AI model." is on the level board.
  - Source: `LevelBoard.tsx`.
- **PUZZLES-NFR-03**: Errors are shown in plain words and the typed answer is kept.
  - Status: Built in the code. Not run with a failing model.
  - Acceptance check: with the model failing, the alert shows and the answer box still holds the typed text.
  - Source: `PuzzlePage.tsx`; `PuzzleResult.tsx`.
- **PUZZLES-NFR-04**: Phone layout works without sideways scrolling.
  - Status: Unknown. Code uses one column on small screens. Not run at phone width.
  - Acceptance check: open the page at 390px wide; no horizontal scroll.
  - Source: `PuzzlePage.tsx`.
