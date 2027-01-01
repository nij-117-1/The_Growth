# Guess Game: data

## Stored records

The app keeps its game in the browser, inside the shared session component when a session is open, and otherwise in browser local storage.

1. **Settings form** (`practice.guess-game.form.v1`). Saved with `usePersistedForm`. In a session, it is saved in the tool's session file (`sessions-practice.guess-game.json` under the per-user data folder in `DATA_DIR`). Otherwise it is in the browser.
2. **Open game** (`practice.guess-game.session.v1`). Saved with `usePersistedState`. Same rule as above. This record holds the hidden answer.
3. **Server side**: nothing. The server keeps no games. The server actions receive the whole game state on each call.

Source: `webui/src/features/practice/guess-game/components/pages/GuessGamePage.tsx` (keys, lines 33 to 34), `webui/src/features/learning/explainer/hooks/usePersistedState.ts`, `webui/src/features/sessions/lib/session-repo.ts`.

## Fields

### Settings form (`GameStartFormSchema`, `types/index.ts`)

- **category**: text, required, 1 to 100 characters. One of the choices (word, movie, sentence, book, celebrity, song) or Random. Set by the person.
- **difficulty**: one of easy, medium, hard, expert, or Random. Set by the person.
- **vocabulary_theme**: text, up to 200 characters, default empty. Optional theme. Set by the person.

### Open game (`GuessGameSession`)

- **mystery_item**: text. The hidden answer. Set by the model at start. Kept in the browser and sent back with every call. Hidden from the learner's view.
- **category**, **difficulty**: text. Set by the person (resolved from Random by the app).
- **max_guesses**: whole number, 1 or more. From the difficulty (10, 7, 5, or 3). Set by the app.
- **guesses**: list of guesses made, with the judgement (closeness 0 to 1). Set by the person and the model.
- **hints**: list of hint texts given so far. Set by the model.
- **asked**: list of question texts asked (only for yes, no, or partly answers are recorded as facts). Set by the person.
- **facts**: list of `{ question, answer }` pairs where the answer is yes, no, or partly. Set by the app from the model's answers.
- **log**: the chat messages shown on the board (assistant and user turns, in Markdown). Set by the app.
- **outcome**: solved, revealed, or out. Set by the app when the game ends.
- **vocabulary_theme**, **avoid** (list of earlier items, up to 20). Set by the app.

### Answer reply values

- **answer**: yes, no, partly, or unclear (`askAnswers`). Set by the model.
- **is_guess**: true or false. True when the question names the answer. Set by the model.
- **closeness**: number 0 to 1. Set by the model on a guess.
- **is_correct**: true or false. Set by the model on a guess; also set by an exact match check.

## Example

Example (made-up values, not real data):

```
category:        "movie"
difficulty:      "medium"
max_guesses:     7
mystery_item:    "(hidden in the browser; not shown)"
hints:           ["It is set in space."]
facts:           [{ question: "Is it older than 1990?", answer: "yes" }]
guesses:         [{ guess: "Alien", closeness: 0.6 }]
outcome:         null
```

## Lifecycle

- **Created**: the settings form on first load. A game is created on "Start game" and its first clue is added to the log.
- **Changed**: each question, guess, hint, and coach step updates the game state in the browser and is saved. A guess uses one try.
- **Ended**: the game ends on a correct guess (solved), when the tries run out (out), or on "Give up" (revealed). The outcome and the summary are kept in the game state.
- **Replaced**: "Start a new game" (second tap) replaces the open game.
- **Deleted**: clearing the draft or deleting the session removes the saved game. No other deletion control was found.
- **Old records**: the "already played" list keeps the last 20 items when a new game starts. No retention period was found.
- **Exported**: none found.

## Links to other apps' data

- None. The app does not read other apps' records.

## Sent outside the app

- The category, difficulty, theme, and the "already played" list (start call).
- The hidden answer, questions, guesses, hints, and facts (later calls). See `architecture.md`.
