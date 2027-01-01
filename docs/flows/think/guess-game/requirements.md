# Guess Game: requirements

Status meanings: Built (the code does it), Partial (part is done), Not built (asked for but absent), Unknown (checked by reading only, not run).

## Functional

- **GUESS-FR-01** (Built): The learner can start a game with a category, a difficulty, and an optional theme.
  - Acceptance: press "Start game" with defaults; the board shows "First clue:" and a clue.
  - Source: `actions/index.ts` (`startGameAction`), `components/pages/GuessGamePage.tsx`, `lib/options.ts`.

- **GUESS-FR-02** (Built): The learner can ask yes/no questions for free, and gets one of four answers.
  - Acceptance: send a question in Ask mode; the reply starts with "Yes.", "No.", "Partly.", or "Can’t answer that with yes or no."
  - Source: `actions/index.ts` (`askAction`), `components/pages/GuessGamePage.tsx` (`ASK_LABELS`).

- **GUESS-FR-03** (Built): A question that names the answer counts as a guess, not a question, and uses no try.
  - Acceptance: ask "Is it Alien?" in Ask mode; the reply says it counts as a guess and asks the learner to switch to Guess.
  - Source: `components/pages/GuessGamePage.tsx` (`playTurn`, ask branch), `actions/index.ts` (`is_guess`).

- **GUESS-FR-04** (Built): Guesses use one try, and the game ends when the tries run out.
  - Acceptance: with Expert (3 guesses), three wrong guesses show "Out of guesses".
  - Source: `lib/options.ts` (`MAX_GUESSES_BY_DIFFICULTY`), `components/results/GuessGameBoard.tsx`.

- **GUESS-FR-05** (Built): A correct guess ends the game as solved.
  - Acceptance: guess the answer; the board shows "Solved!" and the log shows the answer.
  - Source: `actions/index.ts` (`guessAction`, `isExactMatch`), `components/results/GuessGameBoard.tsx`.

- **GUESS-FR-06** (Built): Wrong guesses show how close they are, in words.
  - Acceptance: a wrong guess shows one of "Very close", "Warm", "Lukewarm", "Cold".
  - Source: `lib/game-state.ts` (`warmthLabel`).

- **GUESS-FR-07** (Built): The learner can ask for hints and coaching for free.
  - Acceptance: press "Hint" and "Coach me"; each adds a reply to the log and uses no try.
  - Source: `actions/index.ts` (`hintAction`, `coachAction`), `components/results/GuessGameBoard.tsx`.

- **GUESS-FR-08** (Built): The learner can give up, and the answer is then shown.
  - Acceptance: "Give up" (second tap) shows "Answer revealed" and the answer.
  - Source: `components/results/GuessGameBoard.tsx`, `components/pages/GuessGamePage.tsx`.

- **GUESS-FR-09** (Built): The hidden answer is not shown in replies until the game ends.
  - Acceptance: hints and replies do not contain the hidden answer (the answer is removed by `redactAnswer`), except for a correct guess.
  - Source: `lib/game-state.ts` (`redactAnswer`), `actions/index.ts` (`hide`).

- **GUESS-FR-10** (Built): Starter questions are offered from questions not yet asked.
  - Acceptance: the starter list shows up to three questions, none of which was asked before.
  - Source: `lib/progress.ts` (`pickStarterQuestions`), `components/results/GuessGameBoard.tsx`.

- **GUESS-FR-11** (Built): Replacing or ending a game needs a second tap.
  - Acceptance: "Start a new game" asks "Tap again to replace this game"; "Give up" asks "Tap again to end the game".
  - Source: `components/pages/GuessGamePage.tsx`, `components/results/GuessGameBoard.tsx`.

- **GUESS-FR-12** (Partial): The open game survives a reload.
  - Acceptance: start a game, reload; the game returns. Not run in a browser; the mechanism is the saved session hook.
  - Source: `usePersistedState` with key `practice.guess-game.session.v1`.

- **GUESS-FR-13** (Built): The board says the clues and replies are AI-generated and can be wrong.
  - Acceptance: the note "AI-generated: the clues and replies come from an AI model and can be wrong." shows under the progress line.
  - Source: `components/results/GuessGameBoard.tsx`.

## Non-functional

- **GUESS-NFR-01** (Partial, code only): The hidden answer is kept in the browser and sent with each call. It is not stored on the server.
  - Acceptance: the game state holds `mystery_item`; the server does not write it to a file. The data is present in the browser and each request.
  - Source: `actions/index.ts` (header comment), `types/index.ts`.

- **GUESS-NFR-02** (Built, code only): Model calls are made only on the server.
  - Acceptance: `lib/generate.ts` runs on the server and uses the learner's model.
  - Source: `webui/src/features/practice/guess-game/lib/generate.ts`.

- **GUESS-NFR-03** (Unknown): Retention of finished games on this device or the session file.
  - Acceptance: a written rule exists. None was found.
  - Source: `lib/progress.ts`.

- **GUESS-NFR-04** (Unknown): Language. The interface is English only.
  - Acceptance: not tested.
  - Source: `components/*.tsx`.
