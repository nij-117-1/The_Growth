# Puzzles

## Summary

Puzzles is the Puzzle Generator at `/think/puzzle`. The person picks a level, and the AI writes one puzzle. The person types an answer, may ask for hints one at a time, may open the solution, and can reopen past puzzles. The AI checks each answer and writes feedback and a short "look at it another way" note.

Terms used in this doc:

- **Round**: one puzzle from the moment it is written to the moment it is replaced or archived.
- **Level**: one of four difficulty tiers, `novice`, `intermediate`, `expert`, `genius`. Shown as the words "Novice", "Intermediate", "Expert", "Genius" in the form options.
- **Clean solve**: solved on the first attempt with no hints. **Solved**: solved on a later attempt, or with hints. **Solution revealed**: the person opened the solution, or gave up. **Not solved yet**: the round is still open.
- **Sealed solution**: the answer the AI writes with the puzzle. The server encrypts it before the browser gets it. Only the server can open it.

## Where it is reached

- Navigation board: Think category, "Start here" group, "/think/puzzle" (`webui/src/features/navigation/lib/app-categories.ts`, line 26). The page title in the registry is "Puzzle Generator".
- Think hub: "Puzzle", in the "More practice tools" group, at `/think/puzzle` (`webui/src/features/gym/think/components/ThinkHub.tsx`, via `webui/src/app/(authenticated)/think/page.tsx`). See [Think Drills](../think-drills/README.md).
- URLs:
  - `/think/puzzle`: the only page.
- Redirect from an old address: `/practice/puzzle/:path*` moves to `/think/puzzle/:path*` (`webui/next.config.ts`, line 121, permanent).

## Sub-apps, tabs, and modes

This app has no tabs and no modes. The parts of the one screen are:

- **Level board**: the start screen. An optional theme box, four level buttons, "Surprise me with any level", and a disclosure for the puzzle type and the thinking skill. Shown when there is no open puzzle, or when the person chooses "New puzzle".
- **Open puzzle**: the puzzle text, the answer box, feedback, hints, the scratchpad, and the solution button. Shares the page with the history list.
- **Warm-up puzzle**: a fixed example, written by the team and labelled "(written by us, not AI)". Shown only when there is no history yet. Not sent to the AI.
- **Your trail and history**: a row of small marks, one per past round, and a list of past puzzles. Each can be reopened.

## Access

- The whole authenticated area checks the sign-in first (`webui/src/app/(authenticated)/layout.tsx`, which calls `validateIdentity()`).
- Every AI action calls the model for the signed-in user. The AI helper calls `validateIdentity()` to find the user's AI settings (`webui/src/features/ai/lib/llm.ts`).
- Saved sessions are read and written through session actions that also call `validateIdentity()` (`webui/src/features/sessions/actions/sessions.ts`).

## Exits and outcomes

- **Next puzzle**: on a finished or open puzzle, writes a new puzzle. The level suggestion follows the last finished puzzle (see `flow.md`).
- **Back to your open puzzle**: on the level board, returns to the open round without changing it.
- **Open again / Continue this puzzle**: on a past round in the history, brings it back as the open round. The open round moves into the history.
- **Dismiss** and **Stop waiting**: stop the wait banner. The server may still finish, but nothing new is shown.
- Nothing leaves the site except the model calls described in `architecture.md`.

Outcome: each round's status (clean solve, solved, revealed, not solved yet) is shown in the trail and the history.

## Open questions

- The exact text of the error when the AI is not set up was not read. The page shows whatever message the action returns.
- The puzzle type and thinking-skill disclosure title was read ("More options" with the current choices), but not run in a browser.
- Layout at phone widths, and the sticky wait banner on a phone, were not run. Checked by reading only.
- Whether the round is kept in the server session or in this browser depends on whether a session is open. Both paths were read, not run.
- The history list keeps at most 30 rounds in this app's helper (`HISTORY_LIMIT`). Whether the server session keeps a different number was not checked.
- The "Give up" and "Show solution" controls were read; their text and two-tap behaviour were not run.

## Index

- [Architecture](architecture.md): the parts, the server and browser split, the AI calls.
- [Flow](flow.md): the one page, its states, and its actions.
- [Design](design.md): layout, patterns, colour roles, exceptions.
- [Data](data.md): the round record, the form, and where they are stored.
- [Requirements](requirements.md): numbered requirements with status and source.
- Related: [Think Drills](../think-drills/README.md), [Riddles](../riddles/README.md), [Bias Trainer](../bias-trainer/README.md).
- Webui architecture: [webui architecture](../../../webui/architecture.md).
