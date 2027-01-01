# Case File: data

## Stored records

The app keeps its game in the browser, and in the tool's session file when a session is open.

1. **Game** (`practice.deduction.game.v1`). Saved with `usePersistedState` (`CaseFilePage.tsx`). Holds the current case, the position in the case, the learner's picks, and the results. In a session, the value is saved in the tool's session file (`sessions-practice.deduction.json` under the per-user data folder in `DATA_DIR`). Otherwise it is kept in the browser.
2. **Server side**: nothing. No case is stored on the server. The AI case is returned to the browser in the action's reply.

Source: `webui/src/features/practice/deduction/components/CaseFilePage.tsx` (key, line 136), `webui/src/features/learning/explainer/hooks/usePersistedState.ts`, `webui/src/features/sessions/lib/session-repo.ts`.

## Fields

### Case request (`caseRequestSchema`, `types/index.ts`)

- **theme**: one of Everyday life, Workplace, Mystery. Set by the person.
- **level**: one of Easy, Medium, Hard. Set by the person.

### Case (`DeductionCase`)

- **title**: text. Set by the model (or "The late train" for the sample).
- **scraps**: list of 6 to 16 items (the writer is asked for 9 to 13). Each has a source (text) and a text (text). Set by the model, or the hand-written sample.
- **claims**: list of up to 5 claims kept (the writer is asked for 7). Each has a claim (text), a why (text, the reason), a verdict (Proven, Likely, or Not shown), and a proof (list of scrap indexes, starting at 0; empty for Not shown). Set by the model and checked by the solver.

The hidden story is written by the model for its own use (`hidden_story`); it is not stored in the game state and is not shown.

### Game (browser, `Game` in `CaseFilePage.tsx`)

- **data**: the case above.
- **at**: whole number. The index of the current claim.
- **pick**: one of Proven, Likely, Not shown, or empty. The learner's verdict for the current claim.
- **pins**: list of scrap indexes the learner has pinned for the current claim.
- **checked**: true or false. True after "Check my deduction".
- **outcomes**: list of outcomes, one per finished claim (clean, too-far, too-cautious, missing-proof, or extra-pins).
- **past** (optional): finished cases, each with a title, the number of clean deductions, and the total. Kept for the session.
- **sample** (optional): true for the hand-written sample.

### Verdict scale (`lib/grade.ts`)

- Proven is the strongest statement, then Likely, then Not shown. A pick stronger than the key is "too far"; weaker is "too cautious". With the right verdict, pins must match the proof: fewer is "missing proof", more is "extra pins".

## Example

Example (made-up values, not real data):

```
data.title:   "Case of the late train" (AI-written example)
at:           2
pick:         "Likely"
pins:         [1, 4]
checked:      true
outcomes:     ["clean", "too-cautious"]
past:         [{ title: "Office keys", clean: 3, total: 5 }]
```

## Lifecycle

- **Created**: a game is created on "Try the sample case" or when "New case" succeeds.
- **Changed**: each pick and pin changes the game (saved). "Check my deduction" adds an outcome. "Next claim" resets the pick and pins.
- **Finished**: after the last claim, the case is added to `past` with its clean count. "Start another case" starts a new case.
- **Replaced**: "New case" (second tap when in progress) replaces the open case and does not add it to `past`.
- **Deleted**: session deletion removes the session's saved data through the shared session component. No other delete control was found.
- **Old records**: `past` keeps all finished cases of the session. No retention period was found.
- **Exported**: none found.

## Links to other apps' data

- None. The app does not read other apps' records.

## Sent outside the app

- The theme and level (for the writer call), and the scraps and claims (for the solver call). The learner's picks and pins are not sent. See `architecture.md`.
