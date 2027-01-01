# Guess Game

Route: `/think/guess-game` (page file `webui/src/app/(authenticated)/think/guess-game/page.tsx`; `(authenticated)` is a route group and does not appear in the URL).

Catalogue line: "Train deductive thinking: narrow down a hidden answer with yes/no questions and clues." (`docs/APP_CATALOGUE.md`, section Think.)

Page title: "Guess Game". Route metadata title: "Guess Game" with the suffix "Practice".

## Summary

The Guess Game hides an answer (a word, movie, sentence, book, celebrity, or song) chosen by an AI model, and gives the learner a first clue. The learner narrows the answer down by asking yes/no questions (free), asking for hints (free), asking for coaching (free), and guessing (each guess uses one of a limited number of tries). Each guess is judged for how close it is. The game ends when the learner guesses the answer, runs out of tries, or gives up.

Terms used in this folder:

- **Mystery item**: the hidden answer. It is kept in the browser's game state and sent back with each call; the server removes it from replies that are shown to the learner (see `architecture.md`).
- **Ask**: a yes/no question. Free. The model answers "Yes.", "No.", "Partly.", or "Can’t answer that with yes or no."
- **Guess**: an answer attempt. Uses one try.
- **Warmth**: how close a guess is. Labelled "Very close", "Warm", "Lukewarm", or "Cold".
- **Facts**: the yes, no, and partly answers from the questions so far. Used to suggest starter questions.

## Where it is reached

- Category navigation: `webui/src/features/navigation/lib/app-categories.ts` lists `/think/guess-game` under Think.
- Practice tool list: `webui/src/features/practice/lib/guess-game-tools.ts` links to this route.
- Practice pages registry: `webui/src/features/pages/data/pages.ts` lists `/think/guess-game`.
- Older address: `webui/src/features/navigation/lib/app-categories.ts` lists `/practice/guess-game` as an alias of this route. Whether it redirects was read from code only.
- Only URL: `/think/guess-game`.

## Sub-apps, tabs, and modes

There are no tabs. Two input modes sit inside the game, chosen by a two-part control:

- **Ask · free**: send a yes/no question.
- **Guess · uses a try**: send a guess at the answer.

Two helper buttons also sit beside the input: "Hint" (a new clue, free) and "Coach me" (coaching, free).

The game settings are in a separate view ("Game settings" and "Back to game") and are set before a game starts.

## Access

- The route is in the `(authenticated)` group and uses the shared session component (tool id `practice.guess-game`, label "game", session picker on). The actions in `webui/src/features/practice/guess-game/actions/index.ts` do not call `validateIdentity()`; they call the model through `generate.ts` and `getLlmForCurrentUser()`. This was read from code only; see Open questions.

## Exits and outcomes

- **Start game** / **Start a new game**: starts a game. With a game open, the button asks for a second tap ("Tap again to replace this game").
- **Give up**: ends the game. Two taps ("Tap again to end the game"). Outcome: "Answer revealed".
- **Solved!**: a correct guess ends the game.
- **Out of guesses**: when the tries run out.
- **Outcome line**: the game summary, for example "3 guesses · 4 questions · 2 hints" (from `lib/game-state.ts`).

Tries by difficulty (`lib/options.ts`): Easy 10 guesses, Medium 7, Hard 5, Expert 3. The default is 7.

## Open questions

- The hidden answer is kept in the browser's saved game state and sent back with every call. The server removes it from replies, but it is present in the browser and in each request. This is how the code works today; see `architecture.md`.
- Whether the saved game comes back after a reload depends on the shared session storage (read from code only).
- The game is AI-generated. The page says "AI-generated: the clues and replies come from an AI model and can be wrong." Whether the model's answers are checked for accuracy was not found.
- Layout at phone widths and the two-part control were not run in a browser.

## Index

- [architecture.md](architecture.md): parts, server and browser split, request paths, external calls.
- [flow.md](flow.md): pages, steps, and the on-screen text.
- [design.md](design.md): layout, patterns, colour roles, interaction rules.
- [data.md](data.md): stored records, fields, lifecycle.
- [requirements.md](requirements.md): numbered requirements with status and acceptance checks.

Architecture note: `../../webui/architecture.md`.
