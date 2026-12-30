# 015 Guess Game (/think/guess-game)

Status: done, with the shared-shell issues listed under Shared requests.

## Goal
Practise deduction: narrow down a hidden answer with free yes/no questions and hints, then guess it in few tries. The person should always know what they have learned, what a move costs, and what to do next.

## Was it achieving it?
Partly. Before the change:
- The empty state was a settings form plus a static "How to play" card with no example.
- The composer chose Ask or Guess by whether the text ended in "?". A guess typed without "?" spent a try, and nothing made that clear before it happened.
- The transcript was the only record. Once it scrolled, the first clue and early answers were out of view, and nothing summarised what had been learned.
- On phone, a resumed game opened on the settings form. The game sat behind "Back to game" (shared shell).

## What changed
- Ask and Guess are now a visible mode (Ask · free / Guess · uses a try) with one send button. Enter sends in the chosen mode, so no text is guessed by accident.
- A progress line shows a tries strip (dots for used tries), "N of M guesses left", and the question and hint counts.
- "Facts so far" lists each answered question with a Yes, No or Partly tag. Guesses and unclear replies are not recorded as facts. The list is a native details element.
- Starter questions (one tap, free) appear until the first question is asked.
- The empty state's "How to play" card has a worked example, labelled Example.
- Transcript height is smaller so the composer stays on screen on desktop.
- Session type gained an optional `facts` field. Older sessions still load; they show the question count but no facts list.
- New `lib/progress.ts` (pure helpers) with `lib/progress.test.ts`.
- The page's main component carries the "Adopted design" comment.

## Verified
- `npx tsc --noEmit -p .` from webui: 0 errors.
- `node:test` files: progress (6 pass), game-state (3 pass), session-state (6 pass).
- Playwright spec `think-guess-game.spec.ts` on the QA server: 4 passed, 1 skipped (skip is by design, for a first run with no sessions). I added one assertion for the Example block.
- Screenshots (QA account qa015, faked game data in the QA data folder, restored afterwards): desktop 1366 and phone 390, light and dark, for the fresh, in-progress and out-of-guesses states. No sideways overflow, no console errors.
- Error path: a question sent with no AI model configured shows a role="alert" message, and the typed text is kept.

## Not verified
- Real AI replies: the QA server has dummy keys, so the success path for asks, guesses, hints and coaching was checked only with faked stored data.
- Keyboard walk-through of the whole page and the reduced-motion behaviour were not tested by hand. The spinner uses motion-safe classes.
- Contrast of the Yes, Partly and tries-strip colours was not measured.
- Phone layout with the shared header and the settings form was checked as shipped (shared code, unchanged).

## Shared requests
1. Shared sessions shell (ExplainerPageShell or ToolSessions): when a game is in progress, open the game instead of the settings form on phone. Today the person must tap "Back to game".
2. Shared shell, desktop: the game column is about 610px wide beside the settings form. A collapsible settings panel while a game is in play would give the board more room.
3. Shared header (phone): the title "Think · Guess Game" is truncated at 390px. Minor.

## Open decisions for the owner
- The hidden answer (mystery_item and fun_fact) is stored in the browser session and sent back on each move, so it is readable in the stored data. That is how the game already works. Moving the answer to the server would stop the answer being read from the page, but it changes the data model. Should I do that?
- The AI replies and the answer are sent to the configured model; the form already says so. No change made.
