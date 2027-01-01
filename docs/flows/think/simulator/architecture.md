# Virtual Simulator: architecture

## Parts

Pages and routes
- `webui/src/app/(authenticated)/think/simulator/page.tsx`: server route (async). Loads the simulator list and the session list on the server in parallel, turns any error into a readable message, and passes both to the client page. It does not use the shared session component.
- `webui/src/features/practice/simulator/components/SimulatorPage.tsx`: the client page. Holds the current view (library or session), the notices, and calls the server actions.

Components (under `webui/src/features/practice/simulator/components/`)
- `SimulatorLibrary.tsx`: the list of active simulators with Start, Turn off / Turn on, and Delete; the "Turned off" list.
- `CreateSimulatorForm.tsx`: the "Create a simulator" form, the three example descriptions, the draft review, and "Save and start".
- `RunList.tsx`: "Pick up where you left off", the list of sessions.
- `TaskPanel.tsx`: the current task, the goal-check feedback, and the buttons Check goal, Hint, Next task, Compare with an expert, Stuck? Show solution.
- `TerminalPanel.tsx`: the transcript, the example inputs, the input box, and Send.
- `ErrorNote.tsx`: a small error box.

Server actions (`webui/src/features/practice/simulator/actions/index.ts`, marked "use server")
- Simulator list and builder: `listSimulatorsAction`, `draftSimulatorAction` (model call to draft fields), `createSimulatorAction`, `setSimulatorActiveAction`, `deleteSimulatorAction`.
- Sessions: `startSessionAction`, `listSessionsAction`, `sendSessionInputAction`, `checkSessionGoalAction`, `sessionHintAction`, `sessionDebriefAction`, `sessionNextTaskAction`, `deleteSessionAction`.
- Every action returns `ActionResult` (`ok` with data, or `ok` false with a readable error), through `safeAction`.

Engine and builder (server-only libraries)
- `lib/engine.ts`: session logic. `startSession`, `sendInput`, `checkGoal`, `requestHint`, `requestDebrief`, `requestNextTask`, `listSessions`, `removeSession`. Each model step is one forced tool call. Checks the run belongs to the caller before it changes it.
- `lib/builder.ts`: simulator logic. `draftSimulator` (one model call), `createSimulator`, `listSimulators` (built-in plus the learner's own), `setSimulatorActive`, `removeSimulator`, `simulatorForSession`.
- `lib/caller.ts`: `caller()` checks the signed-in learner and reads the active master subject. Without one it returns the "Choose a master subject" message. `modelOrError()` gets the learner's model, or a readable message if none is set up.
- `lib/prompts.ts`: builds the instruction and section text for each call (setup, input, goal check, hint, debrief, next task).
- `lib/environments.ts`: the three built-in simulators (Kubernetes cluster, Linux server, Docker host), the input rules, and the difficulty guide.
- `lib/transcript.ts`: keeps the transcript (up to 200 entries), and gives the last 8 entries to input prompts and the last 40 to goal checks.

Storage (server-only, JSON files under `DATA_DIR`)
- `lib/store.ts` (sessions, file `practice-simulator.json`, at most 200 sessions, scoped by owner and master subject).
- `lib/simulator-store.ts` (the learner's own simulators, file `practice-simulators.json`, at most 300, scoped by owner and master subject).
- `lib/store-core.ts` and `lib/store-file.ts`: the shared document format, the damaged-file check, and the locked read-change-write (`withFileLock`, `writeJsonAtomic`).

Types: `webui/src/features/practice/simulator/types/index.ts` holds the zod schemas for the simulator, the state, the task, the run, and each model reply.

Shared infrastructure used (not owned by this app)
- `webui/src/features/ai/lib/structured.ts`, `webui/src/features/ai/lib/llm.ts`.
- `webui/src/features/master-subject/lib/scope.ts` (the active subject scope).
- `webui/src/features/user-data/lib/json-file.ts` (locked file access).
- `webui/src/features/navigation/components/SetPageTitle`.

## Server and browser split

- Simulators, sessions, transcripts, and state are kept on the server in JSON files. The browser holds only the current view and the text being typed.
- The model is called only on the server (the engine and builder are server-only libraries).
- Each run stores its state after every change. A step that fails does not change the stored run ("Your progress is kept, so try again.").

## Request paths

Start a session:

```
Browser: Start (on a simulator)
  → startSessionAction (server)
    → caller(): checks the signed-in learner and the active subject
    → loads the simulator (built-in or the learner's own, under the active subject)
    → one model call: starting state and the first task
    → saves a new run (owner and subject scope)
  → Browser: shows the session view
```

Send an input:

```
Browser: Send
  → sendSessionInputAction (server)
    → checks the run belongs to the learner; refuses if the task is done
    → one model call: the environment's reply (last 8 transcript entries) and the new state
    → adds the transcript entry, saves the run
  → Browser: shows the output in the transcript
```

Check goal:

```
Browser: Check goal
  → checkSessionGoalAction (server)
    → one model call (last 40 transcript entries): verdict and feedback
    → if passed: task is done, tasks passed goes up
    → saves the run
  → Browser: shows "Why it passed" or "Not met yet. Latest check:"
```

Hint, Compare with an expert (debrief), Next task: each is one model call on the server, then a save. Next task adds the current title to the past tasks list so the model does not repeat it.

Create a simulator:

```
Browser: Draft simulator (description, optional name)
  → draftSimulatorAction → draftSimulator (server): one model call, fields drafted
  → Browser: shows the draft; "Save and start"
  → createSimulatorAction → createSimulator (server): checks the fields, saves under the learner's subject, then starts a session
```

## Connections to other apps

- Today's path content (`webui/src/features/path/today/lib/content.ts`) links to this route with the label "Simulator".
- The practice tool list (`webui/src/features/practice/lib/simulator-tools.ts`) and the pages registry (`webui/src/features/pages/data/pages.ts`) link to this route.
- The master subject scope (`webui/src/features/master-subject/`) decides which simulators and runs the learner sees. Changing the active subject changes the list.

## AI and external calls

What runs on the server
- Drafting a simulator: one model call (the drafted fields and a short reasoning note).
- Starting a session: one model call (starting state and first task).
- Each input: one model call.
- Check goal, hint, debrief, and next task: one model call each.
- Each uses the learner's AI settings through `caller.ts` (`modelOrError`). With no AI profile, the page shows "No AI profile is set up for your account, so the simulator cannot run. Set one up, then try again."

What user data is sent
- The simulator description, name, and the learner's own simulator fields (for drafting).
- The simulator definition, the current state, the task, and the transcript (for every session call).
- The learner's typed inputs.

What comes back
- Drafted fields (name, field, summary, role, environment rules, state guide, task style, example inputs).
- Environment output text (up to 4000 characters), the new state (objects with kind, name, namespace, attributes; up to 200 objects), and reasoning.
- Goal verdict, feedback (up to 800 characters), hint (up to 600 characters), debrief (up to 8000 characters), and the next task.

What the person sees on failure
- "The simulator could not answer. Your progress is kept, so try again." (model step failed).
- "The request did not finish. Check your connection and try again." (request did not reach the server).
- "Saved practice data could not be read. Nothing was changed." (damaged store file; nothing is overwritten).
- "Your simulators could not be loaded. Reload the page to try again." (the list could not load).

eu-compliance-review applies: the learner's inputs, simulator descriptions, and transcripts are personal text sent to an AI model, and sessions are kept on the server. The create form says "Your description and name are sent to an AI model to draft the simulator."
