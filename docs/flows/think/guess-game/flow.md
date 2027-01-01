# Guess Game: flow

## Steps

1. The learner opens `/think/guess-game`. If no game is open, the game settings show: "Category", "Difficulty", the collapsed "Add a theme (optional)", and "Start game". The steps card explains the game.
2. The learner chooses a category (Random, Word, Movie, Sentence, Book, Celebrity, Song) and a difficulty (Random, Easy · 10 guesses, Medium · 7 guesses, Hard · 5 guesses, Expert · 3 guesses). An optional theme can be typed (placeholder "e.g. space, 90s, your study topic"; hint "Leave blank for any theme.").
3. "Start game" (status "Setting up the game…"). The AI hides an answer and gives the first clue. The board shows "First clue:" followed by the clue.
   - Branch: with a game already open, the button reads "Start a new game" and, after one tap, "Tap again to replace this game".
4. The learner asks a yes/no question in "Ask · free" mode (or taps a starter question, which is chosen from questions not yet asked). The status reads "Answering your question…".
   - Branch: the answer is one of "Yes.", "No.", "Partly.", or "Can’t answer that with yes or no.", followed by the explanation.
   - Branch: if the question names the answer, the reply says "That names an answer, so it counts as a guess. Switch to **Guess** and send it to lock it in." and no try is used.
5. The learner can press "Hint" (free, "Writing a hint…") to get the next hint, or "Coach me" (free, "Writing coaching…") to get coaching text.
6. The learner switches to "Guess · uses a try" and sends a guess. The status reads "Checking your guess…". The try is used.
   - Branch: a correct guess shows "Solved!" and ends the game.
   - Branch: a wrong guess shows its warmth ("Very close", "Warm", "Lukewarm", or "Cold") and uses one try.
   - Branch: when the tries run out, the board shows "Out of guesses".
7. "Give up" (two taps: "Tap again to end the game") ends the game and shows "Answer revealed".
8. The outcome line shows the game summary, and "Start a new game" begins a new game.

Input box labels: "What to send" (group), "Your yes/no question" or "Your guess" (aria labels), and placeholders "Ask a yes/no question…" or "Type your guess…". Enter sends.

## Page specs

### Page: Guess Game (the only page)

**Identity**
- Route: `/think/guess-game`
- Route file: `webui/src/app/(authenticated)/think/guess-game/page.tsx` (server component)
- Client page: `webui/src/features/practice/guess-game/components/pages/GuessGamePage.tsx` (client component)
- Route group `(authenticated)` is not in the URL.

**Purpose**
- Let the learner narrow down a hidden answer by asking questions, using clues, and guessing within a limited number of tries.

**Layout regions** (settings view)
1. Header: "Guess Game" and the description.
2. Steps card (the three "how to play" steps and an example).
3. Settings form: Category, Difficulty, optional theme, and "Start game".

**Layout regions** (game view)
1. Header and draft status.
2. Game board: the outcome, the progress line, the clue and log, the starter questions.
3. Control row: "Ask · free" and "Guess · uses a try" switch, the input box, "Send", "Hint", "Coach me", and "Give up".

**On-screen text** (from `GuessGamePage.tsx` and `GuessGameBoard.tsx`)

Header and settings
- Heading: "Guess Game"
- Description: "Practise deduction: ask yes/no questions, use clues, and guess the hidden answer."
- Steps (in "How to play"):
  - "Start a game. The AI hides an answer and gives you the first clue."
  - "Ask yes/no questions. Questions and hints are free."
  - "Guess when you are ready. Only guesses use up tries, and each one tells you how warm you are."
- Example: "Example", "Guess:" with "Octopus" and "→ Correct!"
- Fields: "Category"; "Difficulty"; disclosure "Add a theme (optional)"; field "Theme" (placeholder "e.g. space, 90s, your study topic"; hint "Leave blank for any theme.")
- Submit: "Start game" (or "Start a new game"; after one tap "Tap again to replace this game")
- Pending: "Setting up the game…"
- Back link: "Game settings" (back) and "Back to game" (result)

Category and difficulty choices (`lib/options.ts`)
- Category: Random, Word, Movie, Sentence, Book, Celebrity, Song
- Difficulty: Random, "Easy · 10 guesses", "Medium · 7 guesses", "Hard · 5 guesses", "Expert · 3 guesses"

Board (`GuessGameBoard.tsx`)
- Outcome: "Solved!", "Answer revealed", "Out of guesses"
- Progress line: "{n} question(s) · {n} hint(s)." followed by "AI-generated: the clues and replies come from an AI model and can be wrong."
- Empty: "Your clues and guesses will appear here."
- Working status: the named step or "Working…"
- Starter note: "Not sure where to start? Tap a question. Asking is free."
- Mode group "What to send": "Ask · free", "Guess · uses a try"
- Input: placeholder "Ask a yes/no question…" or "Type your guess…"; aria label "Your yes/no question" or "Your guess"
- Helper under the input: "Asking is free. Enter sends the question." or "This uses one of your tries. Enter sends the guess."
- Helper buttons: "Hint", "Coach me"
- "Give up" (armed: "Tap again to end the game")

Replies in the log (`GuessGamePage.tsx`)
- Answer replies: "**Yes.**", "**No.**", "**Partly.**", "**Can’t answer that with yes or no.**" followed by the explanation
- Guess reply when the question names the answer: "That names an answer, so it counts as a guess. Switch to **Guess** and send it to lock it in."
- Clue: "**First clue:** {clue}"
- Hint: "**Hint {n}:** {hint}"

Warmth words (`lib/game-state.ts`): "Very close", "Warm", "Lukewarm", "Cold"

**States**
- Empty (no game): the settings form and the steps card with the example.
- Loading: "Setting up the game…" (start), "Answering your question…", "Checking your guess…", "Writing a hint…", "Writing coaching…". The board stays in place.
- Error: the message from the action in a box with role "alert" near the control row; the game state is kept.
- Success: the board with the log, the progress line, and the next actions (ask, guess, hint, coach, give up).
- Ended: the outcome heading with "Answer revealed", "Solved!", or "Out of guesses", and "Start a new game".

**Actions**
- "Start game": starts a game; with a game open, a second tap replaces it.
- "Send" (Ask): asks a question; free; recorded in the log and the facts list if it is a yes, no, or partly answer.
- "Send" (Guess): uses one try; ends the game when solved or out of tries.
- "Hint" and "Coach me": free; add to the log.
- "Give up": second tap; reveals the answer.
- Starter question: asks that question; free.

**Data on this page**
- See `data.md`.
