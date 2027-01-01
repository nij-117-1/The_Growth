# Guess Game: architecture

## Parts

Pages and routes
- `webui/src/app/(authenticated)/think/guess-game/page.tsx`: server route. Sets the page title and wraps the client page in the shared session component (tool id `practice.guess-game`, label "game", session picker on).
- `webui/src/features/practice/guess-game/components/pages/GuessGamePage.tsx`: the client page. Holds the settings form, the game state, the turn queue, and calls the server actions. Its "use client" file applies the turn results to the game state.

Components (under `webui/src/features/practice/guess-game/components/results/`)
- `results/GuessGameBoard.tsx`: the board. Shows the outcome, the progress line, the clue and log, the starter questions, the Ask and Guess control, the Hint and Coach me buttons, and Give up.

Server actions (`webui/src/features/practice/guess-game/actions/index.ts`, marked "use server")
- `startGameAction`: one model call for the hidden item, the first hint, and a fun fact. Returns the first clue with the answer removed.
- `askAction`: one model call that answers a yes/no question, or says the question is a guess.
- `guessAction`: one model call that judges a guess (whether it is correct, how close it is, and a new hint if not correct).
- `hintAction`: one model call for the next hint.
- `coachAction`: one model call for coaching text.
- Each returns a result object (`ok` with data or an error), through `safeAction`.

Server-only generation (`webui/src/features/practice/guess-game/lib/generate.ts`)
- One forced tool call per step through `runStructured`, with the learner's model from `getLlmForCurrentUser`.

Shared libraries (under `webui/src/features/practice/guess-game/lib/`)
- `game-state.ts`: pure rules. Checks for the end of a game, normalises answers, checks for an exact match, removes the answer from text (`redactAnswer`), turns closeness into words (`warmthLabel`), and writes the game summary.
- `progress.ts`: counts questions and hints, and picks up to three starter questions that have not been asked (`pickStarterQuestions`).
- `signatures.ts`: the prompts and the output schemas for each step (ported from an earlier Python service, per its header). Verdict fields come after the reasoning fields, and each call declares an order rule.
- `options.ts`: the category and difficulty choices and the guess limits (`MAX_GUESSES_BY_DIFFICULTY`, default 7).
- `session-state.test.ts`, `game-state.test.ts`, `progress.test.ts`: tests for the pure logic.

Types: `webui/src/features/practice/guess-game/types/index.ts` holds the zod schemas for the form, the game state, and each step's request and reply.

Shared infrastructure used (not owned by this app)
- `webui/src/features/ai/lib/structured.ts`, `webui/src/features/ai/lib/llm.ts`.
- `webui/src/features/learning/explainer/hooks/usePersistedForm.ts` and `usePersistedState.ts`.
- `webui/src/features/sessions/components/tool-sessions.tsx`.

## Server and browser split

- The game state lives in the browser. Each server call receives the state it needs, including the hidden answer (`mystery_item`), the category and difficulty, the hints given, and the guesses so far.
- The server does not store games. The hidden answer is kept in the browser's saved state and is sent back with each call.
- Before a reply goes back to the browser, the server removes the hidden answer from any text it will show (`redactAnswer`). A correct guess is the only case where the answer is shown in the reply (in the "Correct" message).
- The model is called only on the server.

## Request paths

Start a game:

```
Browser: Start game
  → startGameAction (server)
    → validate form; resolve Random for category and difficulty
    → one model call: hidden item, first hint, fun fact (with the "already played" list, up to 20 items)
    → redact the answer from the first hint
    → return game start (max guesses from the difficulty)
  → Browser: saves the game state; shows "First clue:"
```

Ask a question:

```
Browser: Send (Ask mode)
  → askAction (server): hidden item, category, question
    → one model call: answer yes, no, partly, or unclear; or "is_guess" when the question names the answer
  → Browser: adds the answer to the log; adds a fact only for yes, no, or partly answers (not for guesses or unclear replies)
```

Guess:

```
Browser: Send (Guess mode)
  → guessAction (server)
    → one model call: judge the guess (is_correct, closeness 0 to 1, new hint if wrong)
    → exact-match check also applies (isExactMatch)
    → redact the answer from the text unless the guess is correct
  → Browser: applies the try; ends the game when solved or out of guesses
```

Hint and Coach me: each is one model call (`hintAction`, `coachAction`) with the hidden item and the hints so far, then the browser adds the reply to the log.

## Connections to other apps

- The practice tool list (`webui/src/features/practice/lib/guess-game-tools.ts`) and the practice pages registry (`webui/src/features/pages/data/pages.ts`) link to this route.
- No other app's data is read.

## AI and external calls

What runs on the server
- Start: one model call (setup).
- Ask, guess, hint, and coach: one model call each.
- Each uses the learner's AI settings through `getLlmForCurrentUser`.

What user data is sent
- The category, difficulty, the optional vocabulary theme, the "already played" list (up to 20 earlier items), and a random variety seed (for the start call).
- The hidden answer, the question text, the guess text, the hints so far, and the fact list (for the later calls).

What comes back
- Start: the hidden item, the first hint, and a fun fact (the item is not shown to the learner).
- Ask: an answer (yes, no, partly, or unclear), an explanation, and a flag for "is a guess".
- Guess: correct or not, closeness (0 to 1), a new hint, and feedback.
- Hint: the next hint and an encouragement line.
- Coach: coaching text.

What the person sees on failure
- Each failed step shows the readable message from the action. The game state is not changed.
- The board shows "Working…" or the named step ("Answering your question…", "Checking your guess…", "Writing a hint…", "Writing coaching…") while it runs; "Setting up the game…" for start.

eu-compliance-review applies: the learner's questions and guesses are sent to an AI model, and the game state (including the hidden answer) is kept in the browser and sent with each call.
