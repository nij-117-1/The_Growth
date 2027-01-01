# Riddles: data

Riddles keeps its data in two places. The saved sessions are on the server, and the browser keeps a copy when no session is open. The two use the same shape for the values.

## Stored records

### 1. Form values (draft)

- Name: the riddle form draft, key `practice.riddle.form.v1`.
- Storage:
  - With a session open: the server session file for this tool, `sessions-practice.riddle.json`, under the user-data folder for the account (`USER_DATA_DIR`, or `DATA_DIR/user-data`).
  - Without a session: this browser's local storage, under the same key.
- Owner key: the signed-in username (session file) or the browser (local storage).
- Write frequency: when the form changes, after a short pause.

Fields:

- `field_of_interest`: text, up to 200 characters, trimmed. Optional. Set by the person. The theme.
- `riddle_type`: text, 1 to 100 characters. Default "random". Allowed: `random`, `classic riddle`, `wordplay`, `logic riddle`, `lateral riddle`, `cryptic clue`, or a typed value. Set by the person.
- `target_domain`: text, 1 to 100 characters. Default "random". Allowed: `random`, `verbal`, `mathematical`, `spatial`, `lateral`, or a typed value. Set by the person.
- `difficulty_level`: one of `novice`, `intermediate`, `expert`, `genius`, or `random`. Default `intermediate`. Set by the person.

### 2. Open riddle and history

- Name: the round (`practice.riddle.round.v2`) and the history (`practice.riddle.history.v1`).
- Storage: the same two places as the form.
- History cap: at most 25 entries (`HISTORY_LIMIT`). The newest are kept.
- Write frequency: each generate, check, hint, solution toggle, and change of the answer box.

Fields of the round:

- `riddle`: the AI's output:
  - `riddle_text`: text. The riddle. Set by the model.
  - `solution`: text. The answer and its explanation, in plain text. Set by the model. Sent to the browser in the generate response.
  - `cognitive_trigger`: text. Shown as "The mental hook:". Set by the model.
  - `riddle_type`, `target_domain`, `difficulty_level`: optional. The values actually used. Set by the app.
  - `status`: text, default "success".
- `attempts`: a list. Each attempt holds:
  - `answer`: text, the person's guess, trimmed. Set by the person.
  - `evaluation`: `is_correct` (yes or no), `feedback` (text), `thought_redirection` (text), `status` (text). Set by the model.
- `userAnswer`: text. The answer box contents. Set by the person.
- `hints`: a list of text, in the order given. Set by the model.
- `solutionVisible`: yes or no, optional. Whether the solution is open. Set by the person through the button.
- `gaveUp`: yes or no, optional. True once the solution was opened before the riddle was solved. Set by the app.

Fields of one history entry:

- `id`: text. Set by the app.
- `savedAt`: text, an ISO time. Set by the app when the riddle is archived.
- `round`: the round as above.

Allowed values and ranges come from `features/practice/riddle/types/index.ts`.

## Example

Example (made-up values):

```
round:
  riddle: { riddle_text: "(riddle text)", solution: "**Answer:** (answer) and why", cognitive_trigger: "(the hook)", difficulty_level: "intermediate" }
  attempts: [ { answer: "a clock", evaluation: { is_correct: false, feedback: "(feedback)", thought_redirection: "(nudge)" } } ]
  userAnswer: ""
  hints: [ "(one hint)" ]
  solutionVisible: false
  gaveUp: false
```

## Lifecycle

- **Created**: when a riddle is written.
- **Changed**: on each attempt, hint, solution toggle, and change of the answer box.
- **Archived**: the open riddle moves to the history when a new riddle is written, when the draft is reset or cleared, or when a past riddle is reopened. The history keeps the newest 25.
- **Deleted**: "Clear history" (two taps) removes every entry in the history. The open riddle is not removed by it.
- **Exported**: no export is found in this app.
- **Unsolved riddles in the history**: the history hides the solution for riddles that are not finished (`RiddleHistory.tsx`, header comment). The solution is still in the stored entry.

## Links to other apps' data

- None. This app does not read or write the practice log or the Think progress.
