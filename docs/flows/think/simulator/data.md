# Virtual Simulator: data

## Stored records

The app stores its records on the server as JSON files under `DATA_DIR`. Each record is scoped by the learner (owner) and by the learner's active master subject.

1. **Sessions (runs)**: file `practice-simulator.json` under `DATA_DIR` (`webui/src/features/practice/simulator/lib/store.ts`, `DB_PATH`). Holds up to 200 runs (`MAX_RUNS`). Owner key: the learner's name from `validateIdentity()`; scope key: the active master subject (`masterSubjectId`).
2. **The learner's own simulators**: file `practice-simulators.json` under `DATA_DIR` (`lib/simulator-store.ts`, `DB_PATH`). Holds up to 300 simulators (`MAX_SIMULATORS`). Owner and scope keys as above.
3. **Built-in simulators**: code only (`lib/environments.ts`). Not stored; they have no owner.

Both files are written under a file lock with an atomic write. If a file cannot be read, the app refuses to write (see Lifecycle).

## Fields

### Simulator (`SimulatorSchema`, `types/index.ts`)

- **id**: text, 1 to 100 characters. Set by the app.
- **source**: "builtin" or "custom". Set by the app.
- **owner**: text or null. Required for custom simulators. Set by the app from the signed-in learner.
- **masterSubjectId**: text or null. The subject the simulator belongs to. Set by the app.
- **active**: true or false, default true. "Turn off" sets it false. Set by the person.
- **name**: text, 1 to 80 characters. Set by the person, or drafted by the model.
- **field**: text, 1 to 80 characters. Set by the model (or the built-in definition).
- **summary**: text, 1 to 400 characters.
- **role**: text, 1 to 1500 characters. The learner's role in the environment.
- **environmentRules**: text, 1 to 3000 characters. How the environment responds.
- **stateGuide**: text, 1 to 1500 characters. What the environment tracks.
- **taskStyle**: text, 1 to 1000 characters.
- **exampleInputs**: list of up to 5 texts, each up to 200 characters.
- **createdAt**, **updatedAt**: dates as text. Set by the app.

### Session (run) (`SimRunSchema`, `types/index.ts`)

- **id**: text. **owner**: text. **masterSubjectId**: text or null.
- **simulator**: a copy of the simulator definition at the time of the run.
- **difficulty**: one of easy, medium, hard. Set by the person at start.
- **state**: shared environment state: a session description (text, up to 300 characters) and the list of objects (up to 200). Each object has a kind, a name, a namespace, and attributes (text to text). Set by the model.
- **task**: title (up to 120 characters), goal (up to 600), success criteria (up to 600). Set by the model.
- **taskDone**: true or false. True after a goal check passes. Input is paused.
- **pastTasks**: list of earlier task titles in this session (up to 100). Set by the app.
- **tasksPassed**: whole number. **hintsUsed**: whole number. **goalChecks**: whole number, reset when the task changes.
- **transcript**: list of entries, each with the input (up to 4000 characters) and the output (up to 4000 characters), up to 200 entries. Typed by the person; output set by the model.
- **feedback**: text, up to 800 characters. The latest goal check feedback.
- **debrief**: Markdown text, up to 8000 characters, or empty.
- **updatedAt**: date as text.

### Model replies (not stored as such)

- **Setup reply**: reasoning (up to 1200 characters), starting state, first task.
- **Turn reply**: reasoning, state, output text (up to 4000 characters).
- **Goal check reply**: reasoning, verdict (one of the fixed goal verdicts), feedback (up to 800 characters).
- **Hint reply**: hint text (up to 600 characters).
- **Debrief reply**: debrief text (up to 8000 characters).
- **Next task reply**: the next task.

## Example

Example (made-up values, not real data):

```
simulator:   { id: "builtin-kubernetes", source: "builtin", name: "Kubernetes cluster", active: true }
difficulty:  "medium"
task:        { title: "Scale the checkout service", goal: "Three replicas run and are ready.", successCriteria: "kubectl shows 3/3 ready." }
taskDone:    false
tasksPassed: 1
hintsUsed:   2
goalChecks:  1
transcript:  [ { input: "kubectl get pods -n shop", output: "NAME ... READY 1/1 ..." } ]
```

## Lifecycle

- **Created**: a session is created on "Start". A learner's own simulator is created on "Save and start" after drafting. Built-in simulators exist in code.
- **Changed**: each input, check, hint, debrief, and next task saves the run. "Turn off" / "Turn on" changes `active` on the learner's simulator.
- **Deleted**: a session is deleted with "Delete this session". A learner's simulator is deleted with "Delete" (second tap). Deleting a simulator does not delete its sessions (no rule for this was found in the read).
- **Damaged file**: if the file cannot be read, the app refuses to change it and shows "Saved practice data could not be read. Nothing was changed."
- **Old records**: the session file keeps at most 200 runs and the simulator file at most 300; the oldest drop when a limit is reached (the cap logic is in `store-core.ts`, `capPerOwner`).
- **Exported**: none found.

## Links to other apps' data

- The master subject decides which simulators and sessions are shown. The app reads the active subject from the master subject feature; it does not read other apps' records.

## Sent outside the app

- The simulator definition, the task, the state, the transcript (last 8 entries for input, last 40 for a goal check), the learner's typed text, and the drafting fields go to the AI model on each call (see `architecture.md`).
