# Debate: data

The debate keeps its state inside the person's tool session for `practice.debate` (stored on the server for the signed-in account), with a fallback to this device's browser storage when the server cannot be reached. The keys below are the names in the code.

## Stored records

### Form values

- Name: `practice.debate.form.v1` (`STORAGE_KEY` in `lib/constants.ts`).
- Fields:
  - `archetype` (text, 1 to 300 characters): the opponent's type. Default "Cynical Academic".
  - `style` (text, 1 to 300 characters): speech style. Default "data-driven".
  - `intensity` (whole number from 1 to 10): how hard the opponent pushes. Default 7.
  - `influences` (text, 1 to 500 characters): who the opponent is influenced by. Default "Keynes, Behavioral Economics".
  - `topic` (text, 1 to 300 characters): the debate topic. Default "Universal Basic Income".
  - `side` (one of `pro`, `con`): the opponent's side. Default `con`.
  - `mySide` (one of `pro`, `con`, `both`; optional): the person's side. Missing means "pro".
  - `custom_constraints` (text, up to 500 characters, optional): extra limits for the opponent.

### Session (the active debate)

- Name: `practice.debate.session.v2` (`SESSION_KEY`).
- Owner key: the signed-in account, through the tool session `practice.debate`.
- Write frequency: each statement, turn, coach note, and the verdict.
- Fields:
  - `topic` (text): the topic of this debate.
  - `proPersona` and `conPersona` (objects): each has `persona_name`, `system_prompt`, `overall_stance` (one of `aggressive`, `defensive`, `moderate`, `socratic`), `strategic_priorities` (list), `core_values` (list), and `linguistic_quirks` (list).
  - `history` (list): the exchange, each item with `role` (text) and `content` (text). Used to give the model the context.
  - `log` (list): the chat messages shown on screen.
  - `lastTurn` (object or empty): the latest opponent turn with `spoken_argument`, `opponent_analysis`, `core_claim` and `closing_question`.
  - `proTranscript` and `conTranscript` (text): each side's full spoken text, sent to the judge.
  - `complete` (true or false): whether the debate is ended.
  - `verdict` (object or empty): the judge's result (see below).
  - `statements` (list, optional): each statement with `id`, `side` (`pro` or `con`), `source` (`typed` or `ai`), `text`, and `coach` (object or empty).
  - `userSide` (one of `pro`, `con`, `both`, optional): the person's side. Missing means "both".

### Coach note (inside each statement)

- `strength` (text), `weakness` (text), `suggestion` (text), and `rating` (whole number from 1 to 5). The reasoning fields come before the rating in the schema.

### Judge verdict (inside the session)

- `pro_score` and `con_score` (whole numbers from 0 to 10).
- `strongest_argument` and `weakest_argument` (each has `side` and `claim`).
- `winner` (one of `pro`, `con`, `tie`).
- `reasoning` (text) and `judge_comments` (text).

### Past verdicts

- Name: `practice.debate.past.v1` (`PAST_KEY`).
- Holds verdicts of debates that were replaced or cleared, so they stay in the record.
- Limit: 50 entries, newest first.
- Fields of each entry: `topic` (text), `userSide` (optional), `winner` (`pro`, `con`, `tie`), `pro_score` and `con_score` (whole numbers), and `at` (date-time text).

### Record (read only)

- Built from each debate session's saved session and past-verdict entries, for all of the person's sessions of this tool.
- Each entry has `sessionId`, `name` (the session name), `topic`, `userSide`, `updatedAt`, `winner`, `proScore` and `conScore`.
- Shows up to 10 entries in the list.

## Example (made-up values, for illustration only)

Example past verdict:

- `topic`: "Example: a four-day working week"
- `userSide`: "pro"
- `winner`: "con"
- `pro_score`: 6
- `con_score`: 7
- `at`: "2027-01-02T18:00:00.000Z"

## Lifecycle

- Created: a session when a debate starts; a past verdict when a judged debate is replaced or cleared.
- Changed: the session at each step of the debate; the form values as the person types.
- Deleted: a debate session is cleared when the person starts a new debate or clears it, after its verdict is archived; a whole session is removed through the session list.
- Exported: not in the files read.
- Old records: older versions of these keys (for example the form key `.v1` and the session key `.v2`) are read as they are written; a saved session without `mySide`, `statements` or `userSide` still loads with defaults.

## Links to other apps' data

- None. The record reads only this tool's sessions.
