# Battleground Simulator: data

## Stored records

The app keeps its work in three places. None is kept on the server by the model calls.

1. **Battle form** (`practice.battleground.form.v2`). Saved with `usePersistedForm`. Inside the shared session component it is saved into the tool's session file (`sessions-practice.battleground.json` in the per-user data folder under `DATA_DIR`); otherwise it is kept in the browser.
2. **Open battle** (`practice.battleground.session.v2`). Saved with `usePersistedState`. Same rule as above.
3. **Record** (`practice.battleground.history.v1`). Saved with `usePersistedState`. Finished battles, newest first, up to `MAX_ARCHIVE` entries.

Source: `webui/src/features/practice/battleground/components/pages/BattlegroundPage.tsx` (keys), `webui/src/features/learning/explainer/hooks/usePersistedState.ts`, `webui/src/features/sessions/lib/session-repo.ts`.

## Fields

### Battle form (`BattleStartFormSchema`, `types/index.ts`)

- **name** (callsign): text, up to 100 characters, may be empty. Set by the person.
- **expertise**: text, required, 1 to 100 characters. Chosen or typed. Random is allowed. Set by the person.
- **style** (combat style): text, required, 1 to 100 characters. Chosen or typed. Random is allowed. Set by the person.
- **background**: text, up to 600 characters, may be empty. Set by the person.
- **domain** (battleground): text, required, 1 to 100 characters. Chosen or typed. Random is allowed. Set by the person.
- **difficulty**: one of Random, easy, medium, hard. Set by the person.
- **custom_notes** ("Include or avoid"): text, up to 1000 characters. Set by the person.

The validation messages are in the schema, for example "Keep the callsign under 100 characters", "Pick or type your expertise", "Keep your background under 600 characters", "Keep the instructions under 1000 characters".

### Battle state (`BattlegroundSession`, `types/index.ts`)

- **id**: text. The battle's id from setup.
- **context**: domain (text), difficulty (easy, medium, or hard), scenario context (text), terrain (text), user profile (text), opponent profile (text). Set by the model at setup.
- **opponent strategy** and **first impression** (text), **mission objective** (text, up to 1000 characters), **rules of engagement** (list of text). Set by the model.
- **userHealth**, **opponentHealth**: whole numbers 0 to 100. Set by the model at setup; changed by the app from each verdict.
- **challenge**: tactic (one of ten fixed tactic names), briefing, challenge, question, constraints (list), intel (text). Set by the model.
- **rounds**: for each round, the round number, the challenge, the move (up to 4000 characters), the verdict, and the health change. Set by the person (move) and the app (verdict).
- **opponent learning log**: text. Set by the model; sent back with each call.
- **debrief**: Markdown text, or empty. Set by the model on "Review my decisions".

### Verdict (`BattleEvaluation`)

- **score**: number 0 to 1, shown as a percentage.
- **feedback**, **narrative**, **battlefield_shift**, **termination_reason** (text). **stronger_move** (text, optional).
- **hp_delta_user**, **hp_delta_opponent**: numbers (health changes).
- **is_terminated**: true or false (whether the battle ends).

### Archive entry (`BattleArchiveEntry`, `lib/archive.ts`)

- **id**: text. The battle's id.
- Outcome text, the rounds (score and tactic per round), the ended reason (text), and the drill (text, from the review; added later).

## Example

Example (made-up values, not real data):

```
domain:            "Urban defence"
difficulty:        "medium"
expertise:         "Crisis management"
style:             "Methodical and patient"
background:        "Ten years as a site manager."
custom_notes:      "Keep the setting on a river crossing."
userHealth:        72
opponentHealth:    41
round 2 verdict:   score 0.7, hp_delta_user -8, hp_delta_opponent -15, is_terminated false
```

## Lifecycle

- **Created**: the form on first load (defaults). A battle is created on "Enter the battleground" and its opening challenge. A round is added on each commit.
- **Changed**: the form is saved as the learner types. Rounds change on each commit. The debrief is written on "Review my decisions".
- **Archived**: a battle is added to the record when it ends (victory, defeat, the end, or "ended early") and when a new battle replaces an open one.
- **Deleted**: "Clear history" (second tap) empties the record. Replacing a battle (second tap) discards the open battle. Session deletion removes that session's data through the shared session component.
- **Old records**: the record keeps at most `MAX_ARCHIVE` entries; older entries drop off. The list shows the latest 10.
- **Exported**: a Markdown report is built from the battle (`lib/report.ts`). The control that downloads or copies it was not found in a read of the page.

## Links to other apps' data

- None. The drill is taken from this app's own review. The app does not read other apps' records.

## Sent outside the app

- The set-up fields, the learner's moves, the context, the challenge, the health values, and the learning log go to the AI model on each call (see `architecture.md`).
