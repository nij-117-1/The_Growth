# Puzzles: architecture

## The parts

- **Route page** (`webui/src/app/(authenticated)/think/puzzle/page.tsx`): sets the page title and wraps the page in the sessions component with the tool id `practice.puzzle`.
- **Sessions wrapper** (`webui/src/features/sessions/components/tool-sessions.tsx`): lets the person keep several named sessions of this tool. Holds the saved values on the server when a session is open.
- **PuzzlePage** (`webui/src/features/practice/puzzle/components/pages/PuzzlePage.tsx`): a client component. Holds the form, the open round, the history, and the four request states. Decides whether to show the level board or the open puzzle.
- **LevelBoard** (`features/practice/puzzle/components/board/LevelBoard.tsx`): the start screen, the level buttons and the options disclosure.
- **WarmUp** (`features/practice/puzzle/components/board/WarmUp.tsx`): the fixed example with its answer.
- **PuzzleResult** (`features/practice/puzzle/components/results/PuzzleResult.tsx`): the open puzzle: text, answer box, verdict, hints, scratchpad, solution.
- **PuzzleHistory** (`features/practice/puzzle/components/results/PuzzleHistory.tsx`): the trail and the list of past rounds.
- **Server actions** (`features/practice/puzzle/actions/index.ts`): `generatePuzzleAction`, `evaluatePuzzleAction`, `puzzleHintAction`, `revealPuzzleSolutionAction`.
- **Sealing** (`features/practice/puzzle/lib/seal.ts`): server-only. Encrypts and opens the solution with the app's AES-256-GCM helper (`features/ai/lib/crypto`).
- **Prompts** (`features/practice/puzzle/lib/prompts.ts`): the instructions sent to the model for generate, evaluate, and hint.
- **Output schemas** (`features/practice/puzzle/lib/schema.ts`): the fields the model must return, and the order it writes them in.
- **Types and form schema** (`features/practice/puzzle/types/index.ts`): the request and response shapes and the form rules.
- **Options** (`features/practice/puzzle/lib/options.ts`): the labels of the form choices.
- **Progress rules** (`features/practice/puzzle/lib/progress.ts`): the outcome of a round, the record per level, and the suggested level.
- **History rules** (`features/practice/puzzle/lib/history.ts`): solved state, totals, and the history cap.
- **Shared form and state hooks** (`features/learning/explainer/hooks/`): `usePersistedForm`, `usePersistedState`, `useToolRequest`. Save drafts and run requests. Their storage is described in `data.md`.
- **Shared draft status** (`features/learning/explainer/components/DraftStatus.tsx`): the "reset" and "clear" controls for the draft.

## Server and browser split

- The server writes the puzzle, the answer, and the solution. The browser gets the puzzle text, persona, and cognitive trigger, and a sealed token for the solution.
- The browser never holds the solution in readable form. It sends the sealed token back when it asks for a check, a hint, or the solution. The server opens the token each time.
- The model runs only on the server. Generation, checking, and hints use the person's own AI settings.
- The browser keeps the open round, the history, and the form values, in the session or in local storage (see `data.md`).
- The notes (scratchpad) stay in the browser and in the saved round. They are not sent to the model.

## Request path

```
Generate (the start button, or the level and topic controls)
  → PuzzlePage form check (topic length, type and domain not empty)
  → generatePuzzleAction (server)
      → resolves "random" choices on the server
      → model call (light tier) with puzzle instructions
      → returns the puzzle text, persona, trigger, and a sealed solution
  → browser stores the new round and archives the old one

Answer "Check answer" or Ctrl+Enter
  → evaluatePuzzleAction (server)
      → opens the sealed solution
      → model call (default tier) with the puzzle, the official solution, and the answer
      → returns the verdict, score, feedback, hint (only when wrong), and prompt
  → browser adds the attempt to the round

"Get a hint"
  → puzzleHintAction (server)
      → opens the sealed solution; model call (light tier) with the hints so far
      → returns one hint
  → browser adds the hint to the round

"Give up and show the answer" (second tap)
  → revealPuzzleSolutionAction (server)
      → opens the sealed solution and returns it (no model call)
  → browser shows the solution and marks the round as given up when it was not solved
```

## Connections to other apps

- **Think hub**: links to this page from the "More practice tools" group.
- **Sessions**: this page's saved values live in the sessions store for the tool `practice.puzzle`.
- **Think drills**: this app does not write to the practice log or the dated results. Nothing in the Think progress changes when a puzzle is solved.

## AI and external calls

- **Generate puzzle** (`generatePuzzleAction`): sent to the model: the theme (or the words "Not chosen: pick any theme that suits the puzzle." when empty), the puzzle type, the thinking skill, the difficulty, and a random variety seed. Uses the light tier. Returns: puzzle persona, puzzle text, cognitive trigger, and the sealed solution.
- **Check answer** (`evaluatePuzzleAction`): sent to the model: the puzzle text, the puzzle type, the official solution (opened on the server, so it is sent to the model), and the person's answer. Uses the default tier. Returns: whether it is correct, a score from 0 to 1, feedback, a hint (only when wrong), and a short prompt.
- **Hint** (`puzzleHintAction`): sent to the model: the puzzle text, type, the official solution, and the hints already given. Uses the light tier. Returns: one hint.
- **Reveal** (`revealPuzzleSolutionAction`): no model call.
- **What the person sees on failure**: the form error or the alert under the request. Failed checks show a plain message in the answer area. The solution can be asked for again after a failure.
- **Data leaving the server**: the data listed above. The scratchpad does not leave.
- **eu-compliance-review applies**: the app sends the person's theme, choices, and answers to the AI model. The form text says so: "AI writes and checks each puzzle. Your theme, choices and answers are sent to your AI model."
