# Puzzles: data

Puzzles keeps its data in two places. The saved sessions are on the server, and the browser keeps a copy when no session is open. Both use the same shape for the values.

## Stored records

### 1. Form values (draft)

- Name: the puzzle form draft.
- Storage:
  - With a session open: in the server session file for this tool, `sessions-practice.puzzle.json`, under the user-data folder for the account (`USER_DATA_DIR`, or `DATA_DIR/user-data`). Key: `practice.puzzle.form.v1`.
  - Without a session: this browser's local storage, under the same key.
- Owner key: the signed-in username (session file) or the browser (local storage).
- Write frequency: when the form changes, after a short pause.

Fields:

- `field_of_interest`: text, up to 200 characters, trimmed. Optional. Set by the person. The theme.
- `puzzle_type`: text, 1 to 100 characters. Default "random". Allowed: `random`, `riddle`, `logic grid`, `sequence`, `wordplay`, `cipher`, or a typed value. Set by the person.
- `target_domain`: text, 1 to 100 characters. Default "random". Allowed: `random`, `verbal`, `mathematical`, `spatial`, `lateral`, or a typed value. Set by the person.
- `difficulty_level`: one of `novice`, `intermediate`, `expert`, `genius`, or `random`. Default `intermediate`. Set by the person.

### 2. Open round and history (the puzzle record)

- Name: the round (`practice.puzzle.round.v3`) and the history (`practice.puzzle.history.v1`).
- Storage: the same two places as the form. In the history, at most 30 rounds are kept.
- Owner key: as above.
- Write frequency: each generate, check, hint, reveal, and note change.

Fields of one round:

- `id`: text, unique per round. Set by the app.
- `createdAt`: text, an ISO time. Set by the app when the puzzle arrives.
- `settings`: the form values the puzzle was made with. `field_of_interest` (text), `puzzle_type` (text), `target_domain` (text), `difficulty_level` (one of the four levels). Set by the app, with "random" replaced by the value used.
- `puzzle`: the AI's output:
  - `puzzler_persona`: text, a short voice for the puzzle. Set by the model.
  - `puzzle_text`: text, the puzzle itself. Set by the model.
  - `sealed_solution`: text, the solution encrypted by the server. Set by the server. The browser cannot read it.
  - `cognitive_trigger`: text, the thinking trap the puzzle uses. Set by the model.
  - `puzzle_type`, `target_domain`, `difficulty_level`: optional. The values actually used. Set by the app.
  - `status`: text, default "success".
- `attempts`: a list. Each attempt holds:
  - `answer`: text, the person's answer, trimmed. Set by the person.
  - `evaluation`: the AI's verdict. `is_correct` (yes or no), `accuracy_score` (number from 0 to 1), `evaluation_feedback` (text), `hint_redirection` (text or empty; only when wrong), `metacognitive_prompt` (text), `status` (text). Set by the model, then checked by the app.
- `userAnswer`: text. The answer box contents. Set by the person.
- `notes`: text, optional. The scratchpad. Set by the person. Never sent to the model.
- `hints`: a list of text. Each is one hint, in the order given. Set by the model.
- `revealedSolution`: text, optional. The solution, once opened. Set by the app.
- `gaveUp`: yes or no, optional. True once the solution was opened before the puzzle was solved. Set by the app.

Allowed values and ranges come from `features/practice/puzzle/types/index.ts`.

## Example

Example (made-up values):

```
round:
  id: "a1b2c3"
  createdAt: "2027-01-01T09:00:00.000Z"
  settings: { field_of_interest: "Ancient Egypt", puzzle_type: "logic grid", target_domain: "spatial", difficulty_level: "expert" }
  puzzle: { puzzle_text: "(the puzzle text)", sealed_solution: "(encrypted)", cognitive_trigger: "(the trap)", status: "success" }
  attempts: [ { answer: "3", evaluation: { is_correct: false, accuracy_score: 0.4, ... } } ]
  hints: [ "(one hint)" ]
  gaveUp: false
```

## Lifecycle

- **Created**: when a puzzle is written. The round and its archived copies are kept on the person's side.
- **Changed**: on each attempt, hint, reveal, note change, and each change of the answer box.
- **Archived**: the open round moves to the history when a new puzzle is written, when "New puzzle" is used, or when a past round is reopened. The history keeps at most 30 rounds; the oldest are dropped.
- **Deleted**: the history shows no delete button in this app's pages. The draft status control's clear and reset actions both run the new-puzzle handler: they archive the open round, clear it, and reset the form. The history is not cleared by them.
- **Exported**: no export is found in this app.
- **Old records**: rounds saved under earlier keys (for example, `practice.puzzle.round.v2` with the solution in plain text) are not read. The code comment says: "v3: the solution is sealed on the server, so older rounds (which held it in plain text) are ignored."

## Links to other apps' data

- None. This app does not read or write the practice log or the Think progress.
