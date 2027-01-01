# Virtual Simulator: requirements

Status meanings: Built (the code does it), Partial (part is done), Not built (asked for but absent), Unknown (checked by reading only, not run).

## Functional

- **SIM-FR-01** (Built): The learner can start a session in a built-in or their own simulator at easy, medium, or hard difficulty.
  - Acceptance: press "Start" on "Kubernetes cluster"; a session opens with a task; the difficulty is stored on the run.
  - Source: `actions/index.ts` (`startSessionAction`), `lib/engine.ts` (`startSession`), `components/SimulatorLibrary.tsx`.

- **SIM-FR-02** (Built): The learner can type actions, questions, or messages, and the environment answers in text.
  - Acceptance: type "kubectl get pods -n shop" and press Send; an output entry appears in the transcript.
  - Source: `actions/index.ts` (`sendSessionInputAction`), `lib/engine.ts` (`sendInput`), `components/TerminalPanel.tsx`.

- **SIM-FR-03** (Built): The learner can check the goal, and a passed check finishes the task.
  - Acceptance: press "Check goal" after work; "Not met yet. Latest check:" or "Why it passed" shows; on pass the input box says "Task finished. Choose Next task to keep going."
  - Source: `lib/engine.ts` (`checkGoal`), `components/TaskPanel.tsx`.

- **SIM-FR-04** (Built): "Check goal" is disabled until the learner has sent at least one input.
  - Acceptance: a new session shows "Check goal" disabled.
  - Source: `components/TaskPanel.tsx` (disabled when the transcript is empty).

- **SIM-FR-05** (Built): The learner can ask for a hint, and the hint count goes up.
  - Acceptance: press "Hint"; a hint shows under "Hint"; the stored hint count rises by one.
  - Source: `lib/engine.ts` (`requestHint`), `components/TaskPanel.tsx`.

- **SIM-FR-06** (Built): A debrief (expert comparison) is written for a finished task, and the solution path is available with two taps.
  - Acceptance: finish a task; "Compare with an expert" shows; the debrief appears under "Debrief" with the AI note.
  - Source: `lib/engine.ts` (`requestDebrief`), `components/SimulatorPage.tsx`.

- **SIM-FR-07** (Built): The learner can move to a new task in the same simulator, and past task titles are not repeated by the model.
  - Acceptance: press "Next task" on a finished task; a new task appears; the run's past tasks list includes the last title.
  - Source: `lib/engine.ts` (`requestNextTask`), `lib/prompts.ts` (`nextTaskSections`).

- **SIM-FR-08** (Built): The learner can draft a simulator from a plain-text description and save it.
  - Acceptance: write at least 10 characters, press "Draft simulator"; the draft fields show; "Save and start" saves it and starts a session.
  - Source: `lib/builder.ts` (`draftSimulator`, `createSimulator`), `components/CreateSimulatorForm.tsx`.

- **SIM-FR-09** (Built): The learner can turn a simulator off and on, and the off ones are listed apart.
  - Acceptance: press "Turn off"; the simulator moves under "Turned off (n)"; "Turn on" brings it back.
  - Source: `actions/index.ts` (`setSimulatorActiveAction`), `components/SimulatorLibrary.tsx`.

- **SIM-FR-10** (Built): Simulators and sessions are scoped to the active master subject.
  - Acceptance: with no active subject, the page shows "Add a subject first"; a simulator made under one subject does not show under another.
  - Source: `lib/caller.ts`, `lib/store.ts`, `lib/simulator-store.ts`.

- **SIM-FR-11** (Built): Deleting a simulator, deleting a session, or discarding a draft needs a second tap.
  - Acceptance: "Delete" shows "Tap again to delete {name}" after one tap; "Delete this session" shows "Tap again to delete this {name} session"; "Close" in the create form shows "Tap again to discard this simulator draft".
  - Source: `components/SimulatorLibrary.tsx`, `components/CreateSimulatorForm.tsx`, `components/SimulatorPage.tsx`.

- **SIM-FR-12** (Built): The session list lets the learner return to a session.
  - Acceptance: a session appears under "Pick up where you left off" with "In progress" or "Task finished".
  - Source: `components/RunList.tsx`.

- **SIM-FR-13** (Unknown): Deleting a simulator also removes its sessions.
  - Acceptance: not confirmed. No rule was found in the read; sessions may stay after their simulator is removed.
  - Source: `lib/builder.ts` (`removeSimulator`) (read only).

- **SIM-FR-14** (Unknown): The learner can export a session transcript.
  - Acceptance: no export control was found.
  - Source: `lib/transcript.ts` (transcript helpers only).

## Non-functional

- **SIM-NFR-01** (Built, code only): A damaged store file is not overwritten.
  - Acceptance: a damaged file shows "Saved practice data could not be read. Nothing was changed."; no write happens.
  - Source: `lib/store-file.ts` (`loadStoreDocument`, `updateStoreDocument`).

- **SIM-NFR-02** (Built, code only): Every action checks the signed-in learner before it reads or writes.
  - Acceptance: each action calls `caller()` or `validateIdentity()`.
  - Source: `lib/caller.ts`, `actions/index.ts`.

- **SIM-NFR-03** (Built, code only): Input length limits on the model's replies and the learner's text.
  - Acceptance: transcript entries are capped at 4000 characters each; the transcript at 200 entries.
  - Source: `types/index.ts`, `lib/transcript.ts`.

- **SIM-NFR-04** (Unknown): Retention period for sessions and simulators.
  - Acceptance: a written rule exists. None was found; the files are capped by count.
  - Source: `lib/store.ts` (`MAX_RUNS`), `lib/simulator-store.ts` (`MAX_SIMULATORS`).

- **SIM-NFR-05** (Unknown): Language. The interface is English only.
  - Acceptance: not tested.
  - Source: `components/*.tsx`.
