# 003 Puzzles (/think/puzzle)

## Goal
Get a person solving a good puzzle quickly, help them when stuck without spoiling it, and show how they are doing.

## What was wrong (achieved only partly)
- The page opened on a session list. A first puzzle took three steps: New session, fill the form, New puzzle.
- Setup and puzzle were separate pages on phones. There was no place for working out.
- "Give up" was one tap, with no way back.
- Progress was a count hidden in a collapsed list.

## What changed (the "puzzle desk")
- One tap on a level writes a puzzle. The four levels stand as a staircase with your record on each.
- A suggested level follows your last finished puzzle: up after a clean solve, down after opening the solution.
- The open puzzle sits beside hints and a new scratchpad (stacked on phones). Notes are saved with the puzzle, not sent to the model.
- Giving up takes two taps.
- "Your trail": one mark per puzzle (clean, solved, revealed, unsolved), above the history list.
- A hand-written warm-up puzzle before the first one, labelled as not AI.
- "New puzzle" shows the levels and keeps the open puzzle, with "Back to your open puzzle".
- A session cannot be switched while a reply is on the way.

Removed or merged, on purpose:
- The session list landing page is gone. The page opens on the last used session. Switch, rename, duplicate, delete and new session are in the header switcher.
- The difficulty dropdown became the level buttons plus "Surprise me with any level".

Stored keys and formats are unchanged. `PuzzleRound` gained an optional `notes` field.

## Verified (QA server, account qa003, faked rounds)
- Screenshots at 1366 and 390, light and dark: empty, levels with history, open, solved, revealed, error. No sideways overflow or page errors.
- Clicked: generate error (theme kept), check error (answer kept), two-tap reveal, scratchpad kept across views.
- No phone control under 44px in the views the script measured.
- `think-puzzle.spec.ts` rewritten: 4 of 4 pass. `progress` and `history` tests pass. No type errors in the puzzle folders.

## Not verified
- Real AI replies: writing, checking and hints succeeding (the QA keys are dummies).
- The "Stop waiting" bar (dummy calls fail too fast), screen reader, keyboard-only pass, measured contrast.

## Shared requests
- None required. Optional: `deriveSessionName` (features/sessions) named a seeded session "lateral", the thinking skill. A theme or date would read better.

## Open decision for the owner
- Progress and the suggested level are per session, as history always was. A record across all sessions would need a new per-user store.
