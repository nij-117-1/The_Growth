# Foresight Trainer: data

## Stored records

The app keeps its work in four places.

1. **Set-up form** (`practice.foresight-trainer.form.v3`). Saved with `usePersistedForm`. While a session is open in the shared session component, it is saved into that tool's session file (`sessions-practice.foresight-trainer.json` in the per-user data folder under `DATA_DIR`). Otherwise it is in the browser's local storage. Owner key: the signed-in user's session file, set by the session code from `validateIdentity()`; browser storage has no owner key.
2. **Open scenario** (`practice.foresight-trainer.session.v3`). Saved with `usePersistedState`. Same rule as above: the session file when a session is open, the browser otherwise.
3. **Finished scenarios** (`practice.foresight-trainer.history.v1`). Saved with `usePersistedState`. The page comment says these are kept on this device. They survive "New scenario" and hold up to the list the progress panel shows.
4. **Server-side**: nothing. The model calls read the scenario and history sent in each request and keep nothing.

Source: `webui/src/features/practice/foresight-trainer/components/pages/ForesightTrainerPage.tsx` (keys), `webui/src/features/learning/explainer/hooks/usePersistedState.ts`, `webui/src/features/sessions/lib/session-repo.ts`.

## Fields

### Set-up form (`ScenarioFormSchema`, `types/index.ts`)

- **role**: text, required, 1 to 100 characters. The learner's role, for example "team lead". Set by the person (from the list or typed), or "Random".
- **theme**: text, required, 1 to 100 characters. The skill to train, for example "risk management". Set by the person, or "Random".
- **setting**: text, required, 1 to 100 characters. The setting, for example "hospital". Set by the person, or "Random".
- **difficulty**: one of Random, beginner, intermediate, advanced. Set by the person.
- **stakes**: one of Random, low, medium, high. Set by the person.
- **max_scenes**: one of Random, 3, 5, 7, 10. Set by the person.
- **user_context**: text, 0 to 600 characters (after trimming). "Your situation". Optional. Set by the person.
- **custom_instructions**: text, 0 to 800 characters. Optional. Set by the person. "Practise this" fills it with "Train this weak spot: {focus}".

### Open scenario (`ForesightSession`)

- **scenario** (`ScenarioRecord`): id (text), role, theme, setting, difficulty, stakes (text; the model's pick is stored where the person chose "Random"), max_scenes (whole number 1 to 20), custom_instructions (text), blueprint (object from the model; the hidden plan).
- **sceneNumber**: whole number. The current scene. Set by the app.
- **scene**: scene narrative, decision point, time pressure (text), difficulty adjustment (text or null). Set by the model.
- **options**: list of choices. Each has an id (text), a title, an approach type, and a hidden trade-off (text, not shown until commit). Set by the model.
- **history**: list of decision records (see below). Set by the app.
- **review**: the latest coach review (draft or commit). Set by the model.
- **consequences**: immediate effects (list), delayed effects (list), hidden reveal (text), new complication (text), world state update (text). Set by the model on commit.
- **report**: the final report (see below), or null. Set by the model.
- **reviewRating**: "helpful" or "not_helpful". Set by the person. Cleared when a new review arrives.
- **seen**: ticks per scene. Each scene holds a list of ticked effect numbers and the total number of effects. Set by the person.
- **draft**: `optionId` (text, the chosen option id, or the own-option marker, or null), `customChoice` (text), `reasoning` (text), `forecast` (text, optional). Set by the person.
- **log**: the chat messages for the story: scene messages (role assistant) and decision messages (role user). Set by the app.
- **complete**: true or false. Set by the app.

### Decision record (`DecisionRecord`)

- **scene_number**: whole number, 1 or more.
- **choice_made**: text. The option or the own option.
- **approach_type**: text.
- **scores**: five whole numbers from 0 to 10: foresight, empathy, creativity, risk_awareness, reasoning_quality.
- **overall_score**: number (the average of the five, worked out by `overallOf`).
- **thinking_pattern**: text.
- **key_blind_spot**: text (the first blind spot, or "Unknown").
- **foresaw** (added when the person ticks): `seen` (whole number) and `total` (whole number).

### Progress report (`ProgressReport`)

- **overall_growth**, **recommended_focus** (the "Work on next" text), **critical_blind_spot**, **best_moment**, **dominant_pattern**, **score_trend** (text).
- **underused_strengths**: list of text.
- **archetype**: text. **skill_assessment**: one of developing, competent, proficient, expert.

### Finished scenario entry (`ForesightHistoryEntry`)

- **scenarioId**, **title** (the skill), **archetype**, **skill_assessment**, **average** (number), **decisions** (whole number), **endedAt** (text, date and time).
- **transcript** (optional): the scenario as Markdown (story, scores, report). Missing on entries saved before it existed.
- **focus** (optional): the report's advice for next time. Missing on older entries.
- **foresaw** (optional): seen and total ticks over the answered scenes.

## Example

Example (made-up values, not real data):

```
role:              "team lead"
theme:             "risk management"
setting:           "early-stage startup"
difficulty:        "intermediate"
stakes:            "high"
max_scenes:        "3"
user_context:      "I lead a small team. A key client wants a feature by Friday."
custom_instructions: ""
draft.optionId:    "b"
draft.reasoning:   "The client is affected most. The risk is a rushed release."
scenario.history[0].scores: foresight 6, empathy 7, creativity 5, risk_awareness 6, reasoning_quality 7
seen["1"]:         { marked: [0, 2], total: 4 }
```

## Lifecycle

- **Created**: the set-up form on first load (defaults). A scenario is created when "Start scenario" succeeds. A decision record is created on each commit. A report is created when "Write my report" succeeds.
- **Changed**: drafts change as the learner types (saved). Each commit adds a decision. Ticks change each time the learner ticks an effect. "Check my thinking first" changes only the review.
- **Deleted**: "New scenario" clears the open scenario (after a confirmation if work exists). "Clear" in the draft bar clears the form and the open scenario. "Clear finished scenarios" empties the finished list after a confirmation. Session deletion removes that session's saved data through the shared session component.
- **Exported**: the page builds a Markdown transcript of a scenario (`transcriptMarkdown` in `lib/session.ts`) that is kept with the finished entry. The control that downloads or copies it was not found in a read of the page; see Open questions in `README.md`.
- **Old records**: entries saved before `transcript`, `focus`, or `foresaw` existed have those fields missing; the page still reads them.

## Links to other apps' data

- None. The app does not read other apps' records.

## Sent outside the app

- The set-up fields, the situation text, the custom instructions, the options, the learner's choice, reasoning, and forecast, and the decision history go to the AI model on each call (see `architecture.md`).
