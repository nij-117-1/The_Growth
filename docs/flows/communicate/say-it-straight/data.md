# Say It Straight: data

The app keeps its state in the tool session (the person's named session for this tool, stored on the server for the signed-in account). When the server cannot be reached, the same keys are kept in this device's browser storage and are written back later. The keys below are the names used in the code.

## Stored records

### Form draft

- Name: `practice.clarity-trainer.form.v2`
- Storage: tool session, with browser fallback.
- Owner key: the signed-in account, through the tool session `practice.clarity-trainer`.
- Write frequency: each change to the form, with a short delay before it is saved.
- Fields (as used by the page):
  - `difficulty` (text): the difficulty choice. Default `random`.
  - `category` (text): type of situation. Default `random`.
  - `audience` (text): who the person speaks to. Default `random`.
  - `channel` (text): the channel. Default `random`.
  - `tone` (text): not shown any more; always sent as `random`.
  - `stakes` (text): not shown any more; always sent as `random`.
  - `time_limit` (text): ideal length. Default `random`.
  - `user_context` (text, optional): the person's role. Default empty.
  - `real_situation` (text, optional): a real situation the person wants to rehearse. Default empty.

### Current round

- Name: `practice.clarity-trainer.round.v2`
- Storage: tool session, with browser fallback.
- Write frequency: when a scenario is created, a reply is submitted, a rewrite or gold-standard example arrives, or the draft changes.
- Fields:
  - `id` (text): the scenario id from the model step. Required.
  - `createdAt` (date-time text): when the round was created. Required.
  - `scenario` (object): the scenario written by the model (title, situation, characters, goal, constraints, prompt to the person, channel, audience, tone, difficulty, and ideal length in seconds). Required.
  - `draft` (text): the reply text in the box. Empty when none.
  - `attempts` (list): each submitted reply, with `response` (text), `evaluation` (object, see below), and an optional `rewrite` (the tightened version). Empty at the start.
  - `gold` (object, optional): the gold-standard example. Written only when the person asks.
- Evaluation object fields (as used by the page): `user_response`, `scenario`, `feedback` (with `score`), and `analysis` (with `core_message` and `filler_words`). Their full definitions are in `webui/src/features/practice/clarity-trainer/types/index.ts`, which was not read in full.

### Progress list

- Name: `practice.clarity-trainer.history.v1`
- Storage: tool session, with browser fallback. Survives "New scenario".
- Limit: 30 entries (`MAX_HISTORY` in `lib/progress.ts`).
- Fields for each entry:
  - `roundId` (text): the scenario the attempts belong to.
  - `title` (text): the scenario title.
  - `startedAt` (date-time text): when the round started.
  - `scores` (list of numbers): the quality score of each attempt in the round.
  - `fillers` (list of text): filler words found in each attempt, in order.

## Example (made-up values, for illustration only)

Example progress entry:

- `roundId`: "example-round-1"
- `title`: "Example: Late report for the manager"
- `startedAt`: "2027-01-01T09:00:00.000Z"
- `scores`: [6, 8]
- `fillers`: ["basically", "just"]

## Activity log entry

- Written when an evaluation succeeds.
- Key: `practice:clarity:` followed by a short hash of the request. The text itself is not stored in the key or the label.
- Source "practice", area "craft", proof "measured", label "Clarity practice".

## Lifecycle

- Created: a new round when a scenario is created; a new attempt when a reply is evaluated; a new progress entry the first time a round gets an attempt.
- Changed: the draft on each keystroke (after the short delay); rewrites and gold-standard examples are added to the round; a progress entry gets more scores and fillers after each further attempt in the same round.
- Deleted: "New scenario" clears the round (the progress list is kept). "Clear progress" empties the progress list (the round is kept). Deleting a tool session is handled by the session layer; whether it removes these keys was not read.
- Exported: no export is implemented in the files read.
- Old records: the keys end in `.v2` or `.v1`. Older versions of these keys are not read; the page says so in its code comments ("older saved rounds are ignored").

## Links to other apps' data

- None read by this app. The activity log is written to, not read.
