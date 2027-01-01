# Virtual Simulator: flow

## Steps

1. The learner opens `/think/simulator`. The server loads the simulator list and the session list. The library shows "Start a new session" with the active simulators, and "Pick up where you left off" when sessions exist.
   - Branch: without an active master subject, the page shows "Add a subject first" with the text "Choose a master subject before you use the simulator." and does not list simulators.
   - Branch: if the list cannot be loaded, "Your simulators could not be loaded. Reload the page to try again." shows.
2. The learner presses "Start" on a simulator (the label reads "Setting up…" while it runs). The session view opens with the current task and the transcript.
   - Branch: on failure, the message shows in the library.
3. The learner types an action, a question, or a message in the input box and presses "Send" (Enter also sends; Shift+Enter adds a new line). The status reads "Sending…".
   - Branch: while the task is finished, the box reads "Task finished. Choose Next task to keep going." and is disabled.
4. The environment answers in the transcript. The learner can use the example inputs for the simulator (shown as chips above the box).
5. The learner presses "Check goal". The status reads "Checking your work…".
   - Branch: "Check goal" is disabled until the transcript has at least one entry.
   - Branch: "Not met yet. Latest check:" shows with the feedback and the learner keeps working.
   - Branch: "Why it passed" shows when the goal is met; the task is then finished.
6. If the learner is stuck they may press "Hint" ("Thinking of a hint…"), which shows a hint in the task panel.
7. When the task is finished, the panel shows "Next task" and, while no debrief exists, "Compare with an expert" (status "Writing the debrief…"). The debrief appears under the heading "Debrief", with the note "Written by AI. Check important details against a trusted source."
8. "Next task" (status "Writing the next task…") sets a new task in the same simulator and opens input again.
9. "Stuck? Show solution" needs a second tap ("Tap again: ends this task"). It writes the debrief and ends the task (see `README.md`).
10. "Delete this session" removes the session from the list (with the notice "The session was deleted.").
11. On small screens a two-part switch chooses "Task" or "Terminal" (the task label shows "Task · finished" when done).

## Page specs

### Page: Virtual Simulator (the only page)

**Identity**
- Route: `/think/simulator`
- Route file: `webui/src/app/(authenticated)/think/simulator/page.tsx` (async server component)
- Client page: `webui/src/features/practice/simulator/components/SimulatorPage.tsx` (client component)
- Route group `(authenticated)` is not in the URL.

**Purpose**
- Let the learner practise a task inside a text simulator of an environment, with goal checks, hints, and a debrief.

**Layout regions** (library)
1. Header: "Virtual Simulator" title and description.
2. Notices region (status and errors).
3. Left or main area: "Start a new session" with the simulator cards; "Turned off (n)" list below.
4. Side area: "Pick up where you left off" (session list), and "Create a simulator".

**Layout regions** (session)
1. Back control: "All simulators" (text hidden on small screens).
2. Task panel (current task, goal and check, hint, next task, expert comparison, solution).
3. Terminal panel (transcript, example inputs, input box, send).
4. Debrief section (when present).
5. "Delete this session" at the end.

**On-screen text** (from `SimulatorPage.tsx`, `SimulatorLibrary.tsx`, `CreateSimulatorForm.tsx`, `TaskPanel.tsx`, `TerminalPanel.tsx`, `RunList.tsx`)

Header and notices
- Heading: "Virtual Simulator"
- Description (metadata): "Build a simulator for any environment or field, then run sessions in it: type actions, ask questions, and check the goal."
- Notices: "{name} is on. You can start sessions from it." and "{name} is turned off. Find it under "Turned off"." and "The session was deleted."
- Error texts: "The request did not finish. Check your connection and try again."; "Your simulators could not be loaded. Reload the page to try again."

Subject step
- Heading: "Add a subject first"
- Steps: "Use Add subject at the top of the page, or pick one in the subject switcher." and "Come back here. Built-in simulators and your own will appear."
- Message: "Choose a master subject before you use the simulator."

Library (`SimulatorLibrary.tsx`)
- Legend: "Start a new session"
- Buttons per simulator: "Start" (pending "Setting up…"), "Turn off" / "Turn on", "Delete" (armed: "Tap again to delete {name}")
- Group: "Turned off ({n})"
- Empty: "No active simulators. Create one, or turn one back on."
- Difficulty notes: "One step, and the goal names what to change." (easy); "A few linked steps. The goal states the outcome only." (medium); "Something is broken and you only get the symptoms." (hard)
- Built-in simulators (`lib/environments.ts`): "Kubernetes cluster" (field "Cloud and DevOps"), "Linux server", "Docker host"

Session list (`RunList.tsx`)
- Heading: "Pick up where you left off"
- Each entry: "Task finished" or "In progress", "{n} passed", and the date

Create a simulator (`CreateSimulatorForm.tsx`)
- Heading: "Create a simulator"; close button "Close" (armed: "Tap again to discard this simulator draft")
- "Start from an example:" with "Triage desk", "Angry customer", "Restaurant kitchen"
- Field "Describe the environment"; placeholder "Where are you, what is your job there, and who or what do you deal with?"; length hint "Add at least 10 characters."
- Field "Name (optional)"; placeholder "For example: Triage desk, evening shift"
- Note: "Your description and name are sent to an AI model to draft the simulator."
- Submit: "Draft simulator" (pending "Drafting the simulator…")
- Draft review fields: "Field", "Summary", "Your role", "How the environment responds", "What it tracks", "Task style", "Example inputs"
- Submit: "Save and start" (pending "Saving…")

Session (`TaskPanel.tsx`, `TerminalPanel.tsx`)
- "Current task" (region label); "Why it passed" or "Not met yet. Latest check:"
- "Check goal" (pending "Checking your work…"); hint under it: "Try something in the environment first, then check the goal."
- "Hint" (pending "Thinking of a hint…")
- "Next task" (pending "Writing the next task…")
- "Compare with an expert" (pending "Writing the debrief…")
- "Stuck? Show solution" (pending "Writing the solution…"; armed "Tap again: ends this task")
- Terminal region "Session workspace"; history "Session history"; group "Example inputs"
- Section label "Goal and check" (in progress) or "Next steps" (task finished)
- Placeholder "Type an action, a question, or a message"; finished placeholder "Task finished. Choose Next task to keep going."
- Hint under the box (keyboard only): "Enter to send, Shift+Enter for a new line"
- "Send" (pending "Sending…")
- Debrief heading "Debrief"; note "Written by AI. Check important details against a trusted source."
- Session view switch: "Task", "Task · finished", "Terminal"
- "Delete this session"

**States**
- Empty (no simulators): "No active simulators. Create one, or turn one back on." and the create form.
- Loading: the named status text on the button ("Setting up…", "Sending…", "Checking your work…"). The transcript stays.
- Error: the message in a note (`ErrorNote`) or in the notice area with role alert. The transcript and the input are kept.
- Success: the output in the transcript, the check feedback, the next task, and the debrief.

**Actions**
- "Start": creates a run. Can be deleted later.
- "Send": adds an input; cannot be undone, but the run can be deleted.
- "Check goal": records a check; a pass finishes the task.
- "Hint": records a hint (the count goes up).
- "Compare with an expert" and "Stuck? Show solution": write the debrief; the solution option needs a second tap.
- "Next task": sets a new task in the same simulator.
- "Turn off" / "Turn on": hides or shows a simulator; sessions are kept.
- "Delete" (simulator): second tap; removes the simulator.
- "Delete this session": second tap ("Tap again to delete this {simulator name} session"); removes the session.
- "Draft simulator" / "Save and start": drafts and saves a learner simulator.
- "Close" in the create form: second tap discards the draft.

**Data on this page**
- See `data.md`.
