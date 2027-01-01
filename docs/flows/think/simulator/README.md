# Virtual Simulator

Route: `/think/simulator` (page file `webui/src/app/(authenticated)/think/simulator/page.tsx`; `(authenticated)` is a route group and does not appear in the URL).

Catalogue line: "Build a simulator for any environment or field and practise in it." (`docs/APP_CATALOGUE.md`, section Think.)

Page title: "Virtual Simulator". Route metadata title: "Virtual Simulator" with the suffix "Practice".

## Summary

The Virtual Simulator lets the learner practise inside a text-based environment. A simulator is a description of an environment (for example a Kubernetes cluster, a Linux server, or a hospital triage desk) plus rules for how it responds. The learner starts a session, which gives them a task and a starting state. They type actions, questions, or messages; an AI model plays the environment and answers in text. The learner can check the goal, ask for a hint, ask for the solution, or move to the next task. At the end, a debrief is written.

Terms used in this folder:

- **Simulator**: the environment definition. Has a name, a field (for example "Cloud and DevOps"), a summary, the learner's role, environment rules, a state guide, a task style, and example inputs. It is either built-in or made by the learner ("custom").
- **Session (run)**: one practice run in a simulator. Has the current task, its goal and success criteria, the transcript of inputs and outputs, and counters (tasks passed, hints used, goal checks).
- **Task**: one goal for the learner, with a title, a goal, and success criteria. Difficulty sets how much the goal names.
- **Goal check**: the model's judgement of whether the learner's work so far meets the task. Returns a verdict and feedback.
- **Subject**: the learner's active master subject. Simulators and sessions are kept per subject.

## Where it is reached

- Category navigation: `webui/src/features/navigation/lib/app-categories.ts` lists `/think/simulator` under Think.
- Practice tool list: `webui/src/features/practice/lib/simulator-tools.ts` links to this route.
- Path of today content: `webui/src/features/path/today/lib/content.ts` links to this route with the label "Simulator".
- Practice pages registry: `webui/src/features/pages/data/pages.ts` lists `/think/simulator`.
- Older address: `webui/src/features/navigation/lib/app-categories.ts` lists `/practice/simulator` as an alias of this route. Whether it redirects was read from code only.
- Only URL: `/think/simulator`.

## Sub-apps, tabs, and modes

The page has one view at a time, with two panels during a session:

- **Simulator library** (`components/SimulatorLibrary.tsx`): "Start a new session" with the list of active simulators, the "Turned off" list, and the "Create a simulator" form.
- **Session** (`components/SimulatorPage.tsx`): the task panel and the terminal panel. On small screens a switch chooses between "Task" and "Terminal" (the switch shows "Task · finished" when the task is done).
- **Create a simulator** (`components/CreateSimulatorForm.tsx`): describe an environment in plain text and let the model draft the simulator, then save it and start it.

The session list ("Pick up where you left off", `components/RunList.tsx`) sits in the library. Sessions are not a separate app.

## Access

- Every simulator action calls `validateIdentity()` through `caller()` (`webui/src/features/practice/simulator/lib/caller.ts`). It then reads the learner's active master subject. Without one, the page shows a guided step: "Add a subject first", with the text "Choose a master subject before you use the simulator."
- The page itself is in the `(authenticated)` group.

## Exits and outcomes

- **Start**: starts a session in a simulator. The button shows "Setting up…" while it runs.
- **Check goal**: asks the model whether the goal is met (disabled until the learner has sent at least one input). Outcome: "Why it passed" or "Not met yet. Latest check:".
- **Hint**: asks for a hint (the hint count goes up).
- **Stuck? Show solution** (two taps, "Tap again: ends this task"): calls the same debrief step as "Compare with an expert". The page label says it ends the task; what the debrief contains was read from the debrief prompt only.
- **Next task** (shown when the task is finished): asks for the next task in the same simulator.
- **Compare with an expert** (shown when the task is finished and there is no debrief yet): writes the debrief (Markdown text, under "Debrief").
- **Delete this session**: removes the session.
- **Turn off / Turn on**: hides a simulator from the list or brings it back. "Turned off" holds the hidden ones.
- **Delete** a simulator: two taps ("Tap again to delete {name}").

## Open questions

- The draft and the session data are kept on the server (see `data.md`). Whether the page keeps the selected session across a reload was read from code only.
- The three built-in simulators are listed in code; whether a learner can edit them was not found.
- Layout at phone widths (the task and terminal switch) was not run in a browser.
- The debrief is AI-written. The page says "Written by AI. Check important details against a trusted source." Whether the model's text is checked for accuracy was not found in this app.

## Index

- [architecture.md](architecture.md): parts, server and browser split, request paths, external calls.
- [flow.md](flow.md): pages, steps, and the on-screen text.
- [design.md](design.md): layout, patterns, colour roles, interaction rules.
- [data.md](data.md): stored records, fields, lifecycle.
- [requirements.md](requirements.md): numbered requirements with status and acceptance checks.

Architecture note: `../../webui/architecture.md`.
