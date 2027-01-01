# Study Plan: flow

## The steps, in order

1. The person opens the Learn category and chooses "Study Plan", or opens `/learn/roadmap` directly. (Page spec 1.)
2. The Plan page opens on the Roadmaps tab. Each roadmap in the active master subject shows as a card. (Page spec 1.)
3. The person either:
   - a. opens "Create Roadmap", writes a subject, and generates main points with AI or adds them by hand, then creates the roadmap. The app opens it. (Dialog, in spec 1.)
   - b. opens a roadmap with "Open roadmap" or "Go to it". The detail page opens. (Page spec 4.)
   - c. deletes a roadmap from its card after a confirmation. (Dialog, in spec 1.)
4. On the detail page the person works through the list view: marks points done, generates subpoints, adds, renames or removes points, and uses "Continue" to jump to the next open point. Or they switch to the mind map view. (Page spec 4.)
5. The person may switch to the Daily Plan tab and plan one session. (Page spec 2.)
6. The person may switch to the What To Do Now tab and ask for one to three actions. (Page spec 3.)

Branches:

- If no master subject is active, the Roadmaps tab shows a message and hides "Create Roadmap". The detail page is not reachable for roadmaps in another subject.
- If the active master subject changes while a roadmap is open, the app goes back to `/learn/roadmap`.
- If a save fails on the detail page, the change stays on screen and "Retry save" appears.
- If a removal is undone within 8 seconds, the point returns and nothing is sent.

---

## Page spec 1: Plan page, Roadmaps tab

**Identity**

- Route: `/learn/roadmap` (with no `?tool=` or `?tool=roadmaps`).
- Source: `webui/src/app/(authenticated)/learn/roadmap/page.tsx` (server component). It renders `PlanHubPage` from `webui/src/features/learning/roadmap/components/PlanHubPage.tsx` (client component).
- Route group: `(authenticated)` is removed from the URL, so the real URL is `/learn/roadmap`.

**Purpose:** show the person's roadmaps, the next step across them, and the way to create, open or delete one.

**Layout regions**

1. Tab row: Roadmaps, Daily Plan, What To Do Now (shared tab strip, scrolls sideways on phones).
2. Header: heading, one-line description, and the "Create Roadmap" button (hidden when no master subject is active).
3. "Up next" card (shown when any roadmap has an open point and a master subject is active).
4. Alert line for a load or delete error (shown only when there is an error).
5. Search box (shown only when there are more than three roadmaps).
6. Roadmap card grid (two columns from `sm`, three from `xl`), or an empty state.
7. Delete confirmation dialog (hidden until used).

**On-screen text**

Browser tab title (from `metadata` in `roadmap/page.tsx`): "Plan | Learning". The in-page title is set with `SetPageTitle` to "Plan".

Tab labels (from `PlanHubPage.tsx`): "Roadmaps", "Daily Plan", "What To Do Now".

Header (`RoadmapListPage.tsx`):
- Heading: "Learning Roadmap".
- Description: "Turn a goal into an ordered path from where you are to where you want to be, and always know the next step."

Create button (`CreateRoadmapForm.tsx`): "+" followed by "Create Roadmap".

Search (`RoadmapListPage.tsx`): placeholder "Search roadmaps…", label "Search roadmaps".

No master subject (`RoadmapListPage.tsx`):
- Title: "Choose a master subject on the Learn page."
- Text: "Roadmaps belong to one master subject. Once one is active, your roadmaps show here."

No roadmaps (`RoadmapListPage.tsx`):
- Title: "No roadmaps yet"
- Text: "Turn a goal into an ordered path, for example “UI/UX Design” from Beginner to Professional. Each main point gets a “done when”, so you always know the next step."

No search match: "No roadmaps match “{query}”."

Errors:
- "Failed to load roadmaps. Refresh the page to try again."
- "Could not delete the roadmap. Try again."

Card (`RoadmapCard.tsx`):
- Delete button label (for screen readers): "Delete roadmap {subject}".
- Count line: "{n} main point(s) · {n} subpoint(s)", with "point" and "subpoint" in the singular when the count is 1.
- Progress: the progress bar shows "{done} / {total} done" and "{percent}%" (`ProgressBar.tsx`).
- Next line: "Next:" then the next open title, or "All points done".
- Link: "Open roadmap".

"Up next" card (`NextUpCard.tsx`, list variant):
- Heading line: "Up next · {subject}".
- Link: "Open roadmap".
- Roadmap variant (detail page): with no points, "No points yet" and "Add a main point below to start the path."; with everything done, "Everything here is done" and "Add a main point below to set the next goal."

Create dialog (`CreateRoadmapForm.tsx`):
- Trigger: "+ Create Roadmap".
- Title: "Create a Learning Roadmap".
- Description: "Describe what you want to learn. Generate the main points with AI, or skip straight to adding them yourself."
- Master subject line: "Master subject:" then the name, or "none chosen. Pick one on the Learn page first.", then ". The roadmap is saved under it."
- AI notice: "When you generate points, your subject, levels, and instructions are sent to an AI model."
- Section "What to learn": "The skill (topic) inside your master subject, and where you start and finish."
  - Field "Subject", placeholder "e.g. UI/UX Design".
  - Field "Start Level" (choices: Beginner, Intermediate, Advanced, Professional, Expert).
  - Field "Target Level" (same choices).
- Section "How it is written": "The format and the voice of the roadmap."
  - Field "Mode" (choices: Detailed, Short).
  - Field "Persona Style" (choices: Industry Expert, Academic, Teacher, Friendly Mentor).
- Optional: "Instructions (optional)", placeholder "e.g. Add more focus on Figma prototyping".
- Generate button: "Generate Main Points" when there are no points, or "Replace with new points" when there are. While running: "Generating…".
- Points list heading: "Main Points". Count: "{n} topics".
- Empty points: "No main points yet. Generate them above, or add one manually below."
- Per point: number badge, the title, "Rename {title}" and "Remove {title}" icon buttons.
- Add field placeholder: "Add a main point manually…". Its button: "Add".
- Create button: "Create Roadmap". While running: "Creating…".
- Create failure: "Could not create the roadmap. Your draft is kept, so try again." (or the server's message).

Delete dialog (`RoadmapListPage.tsx`):
- Title: "Delete this roadmap?"
- Text: “{subject}” and all of its main points and subpoints will be permanently removed.
- Buttons: "Cancel" and "Delete" (while running: "Deleting…").

**States**

- Empty: the "No roadmaps yet" message, with the example "UI/UX Design".
- Loading: the route's `loading.tsx` file is shown while the server reads the list (the file exists; its text was not read).
- Error: the load or delete message above. The list stays as it was.
- Success: the new roadmap opens at once.

**Actions**

- "+ Create Roadmap": opens the create dialog. Nothing is saved until "Create Roadmap" in the dialog. Undo: cancel the dialog. The draft is kept in this browser (key `learning.roadmap.create.v1`) until a roadmap is created.
- "Generate Main Points" / "Replace with new points": calls the model and replaces the points shown in the dialog. Nothing is saved. Replaces the previous points without a confirmation.
- "Rename {topic}", "Remove {topic}" (dialog points): change the draft list only.
- "Add": adds a point to the draft list only.
- "Create Roadmap" (dialog): saves the roadmap with the draft points and opens it. Confirmed by the page change. Undo: delete the roadmap.
- Card "Open roadmap": opens the detail page.
- Card trash button: opens the delete dialog. "Delete": removes the roadmap and its points for good (no undo). "Cancel": closes the dialog.

**Data on this page:** see `data.md` (the roadmap record, and the draft kept in the browser).

---

## Page spec 2: Plan page, Daily Plan tab

**Identity**

- Route: `/learn/roadmap?tool=daily-plan`.
- Source: `PlanHubPage.tsx` renders `DailyPlanPage` from `webui/src/features/learning/guides/components/pages/DailyPlanPage.tsx` (client component). The server action is `webui/src/features/learning/guides/actions/daily-plan.ts`.
- Real URL: `/learn/roadmap?tool=daily-plan`.

**Purpose:** plan one study session that fits the time available today.

**Layout regions**

1. Tool header: title and description, then the form.
2. Form fields (two to three columns on desktop, one on phones), optional fields in a collapsible group.
3. Submit button, with a note about AI.
4. Result area (empty state or the result, with actions).

**On-screen text** (`DailyPlanPage.tsx`)

- Title: "Daily Study Plan".
- Description: "Plan one study session: timed steps that fit the time you have today, what you are still missing, and one exercise to prove it."
- Busy label: "Planning your day…".
- Fields:
  - "Master Topic", placeholder "e.g. React component design".
  - "Time today" (choices: 30 minutes, 1 hour, 2 hours, Half a day (4 hours)).
  - "Your Level" (choices: Beginner, Intermediate, Advanced).
  - "Target Mastery" (choices: Familiarity, Competency, Expert-Level Troubleshooting, Architectural Design).
  - "What You Already Know (optional)", placeholder "Optional. Leave blank and your level above will be used."
  - "Learning Focus" (choices: Random, Practical, Debugging, Theoretical, Project-Based).
  - "Subtopic Preference (optional)", placeholder "e.g. Compound components".
  - "Previous Session Context (optional)", placeholder "Context from your last study session…".
- Note: "Your entries are sent to an AI model."
- Submit: "Generate Daily Plan". While running: "Planning your day…".
- Empty result: title "No plan yet"; text 'Try the topic "React component design" with 1 hour available.'
- After a result: "Finished this? Plan the next session" (`DailyPlanResult.tsx`). It copies today's objective and steps into "Previous Session Context" and sends a new plan.

**States**

- Empty: "No plan yet" with the example.
- Loading: "Planning your day…".
- Error: the message from the server (the plan is not shown). The result panel's error text was not read.
- Success: the result panel, with the "Finished this? Plan the next session" button.

**Actions**

- "Generate Daily Plan": calls the model. Nothing is saved on the server. The form and the last result are kept in this browser (key `learning.guides.daily-plan.v1`).
- "Finished this? Plan the next session": fills the history field, clears the subtopic field, and generates again. Undo: none, but the next result replaces the last.
- The result's own actions (copy, download, regenerate): labels and behaviour were not read.

**Data on this page:** see `data.md`.

---

## Page spec 3: Plan page, What To Do Now tab

**Identity**

- Route: `/learn/roadmap?tool=now`.
- Source: `PlanHubPage.tsx` renders `WhatToDoNowPage` from `webui/src/features/learning/what-to-do-now/components/WhatToDoNowPage.tsx` (client component). Server actions: `webui/src/features/learning/what-to-do-now/actions.ts`.
- Real URL: `/learn/roadmap?tool=now`.

**Purpose:** stop deciding and start. The person says their goals and current situation, and gets one to three actions, a warning list and the next checkpoint.

**Layout regions**

1. Page header: title, description, and the reset control.
2. Form: Goals, the situation chips, the current situation, and a collapsible "Time and constraints" group.
3. Result: time context, "Start here" action list, "Time check", "Avoid right now", "Next checkpoint" callouts.

**On-screen text**

- Page title: "What To Do Now".
- Description: "Stop deciding and start: say what you want and where you are, and get the one to three things to do right now."
- Busy label: "Getting next actions…".
- Reset button: "Reset" (and "Confirm reset" after the first tap; its label is "Confirm reset: clear the form and last result" for screen readers).
- Goals (required) field, placeholder: "Finish the Android report by Friday" and a second line "Learn React Native navigation".
- Button to add roadmap steps: "Add next steps from my roadmaps" (while loading: "Reading roadmaps…").
- Roadmap goals message (`WhatToDoNowForm.tsx`): "No unfinished roadmap steps found.", "Your roadmap steps are already listed.", "There is no room for more goals."
- "Current situation (required)" field, placeholder "I have 2 hours free, I'm tired, and I haven't started the report.".
- Situation chips (group label "Add to your situation"): "15 minutes free", "1 hour free", "Low energy", "Full of energy".
- "Time and constraints (optional)" group. Its closed summary reads "Now. Add commitments, place, or resources" when empty.
- "Date and time (optional)" field.
- "Constraints or context (optional)" field, placeholder "Dinner at 19:00. Laptop only.".
- Submit: "Get next actions" (keyboard: Ctrl or Cmd with Enter). While running: "Getting next actions…".
- Empty result: heading "No next actions yet"; text "Tell it your goals and where you are right now. It returns the next one to three actions."
- Result:
  - Step label "Start here" on the first open action.
  - "All done. Nice work." when every action is checked.
  - Callouts: "Time check", "Avoid right now", "Next checkpoint".
  - Stale notice: "Inputs changed since this plan. Run Get next actions again to refresh it."
  - Empty plan: "No actions in this plan. Run Get next actions again."
  - Copy button: "Copy" (hidden text on small screens). Copied: "Copied next actions". Failed: "Could not copy. Select the text and copy it instead.".

**States**

- Empty: "No next actions yet".
- Loading: "Getting next actions…" on the button.
- Error: the server's message, for example "Choose a master subject first from the Learn page." or "No actions came back. Add a little more detail and try again.". The previous plan stays on screen.
- Success: the result, with actions you can tick. Ticks are kept in the plan.

**Actions**

- "Add next steps from my roadmaps": reads up to five unfinished roadmap steps and adds them to Goals. Nothing is saved on the roadmap.
- Situation chips: add their text to the situation.
- "Get next actions": calls the model and replaces the result. The form values and result are saved per master subject.
- "Reset" then "Confirm reset": clears the form and the last result. Undo: none after the second tap.
- "Copy": copies the result as text.
- Ticking an action: marks it done in the plan. When every action is ticked, "All done. Nice work." shows, and "What's next?" plans again with the done list.

**Data on this page:** see `data.md`.

---

## Page spec 4: Roadmap detail page

**Identity**

- Route: `/learn/roadmap/[id]`.
- Source: `webui/src/app/(authenticated)/learn/roadmap/[id]/page.tsx` (server component) renders `RoadmapDetailPage` from `webui/src/features/learning/roadmap/components/RoadmapDetailPage.tsx` (client component).
- Real URL: `/learn/roadmap/[id]`.
- Not found: the page calls `notFound()`.

**Purpose:** work through one roadmap: tick points, add and change them, generate subpoints, and see progress.

**Layout regions**

1. Back link "All roadmaps".
2. Header card: subject (heading), badges for the levels, the mode, the persona style and the master subject, a menu (phones) or buttons (desktop), the instructions, and "How the AI was asked to write this roadmap".
3. "Up next" card with "Mark done" and "Go to it".
4. Sticky progress bar with the subject.
5. View switch: List and Mind map, and the save status and undo line (phone bottom bar).
6. The add field and the main point list (list view), or the mind map (map view).
7. Delete dialog.

**On-screen text** (`RoadmapDetailPage.tsx` unless noted)

- Page title: the roadmap's subject. Browser title: "{subject} | Learning Roadmap" (from `roadmap/[id]/page.tsx`).
- "All roadmaps" (back link).
- Badges: the start level, "→", the target level, the mode (as stored: "detailed" or "short"), the persona style (stored value), "Master subject: {name}".
- Menu on phones (label "Roadmap actions"): "Copy as Markdown", "Delete roadmap".
- Buttons on desktop: "Copy as Markdown", "Delete roadmap".
- "Instructions:" (desktop) and "Your instructions" (phone, collapsible).
- "How the AI was asked to write this roadmap" (collapsible, shows the stored persona text).
- Save states:
  - "Saving…" (status).
  - "Your last change was not saved. It is still shown here." with "Retry save".
  - An error line (the message from the server).
- Up next card (`NextUpCard.tsx`, roadmap variant):
  - "Up next" plus the subject.
  - "Done when:" then the milestone.
  - "Mark done" and "Go to it".
  - With no points: "No points yet" and "Add a main point below to start the path." With everything done: "Everything here is done" and "Add a main point below to set the next goal."
- Progress bar: shows "{done} / {total} done" and "{percent}%".
- View switch (group label "Roadmap view"): "List" and "Mind map".
- Undo line: "Removed “{title}”." with "Undo".
- Add field (list view): placeholder "Add a main point manually…", button "Add main point".
- Empty list: title "No main points yet". Text: "Add a main point above, for example “Design basics”. Then open it to add subpoints, or let AI suggest them."
- Empty map: "No main points yet" and "Add a main point to start the map, for example “Design basics”."
- Delete dialog:
  - Title: "Delete this roadmap?"
  - Text: “{subject}” and all of its main points and subpoints will be permanently removed.
  - Buttons: "Cancel", "Delete" (while running "Deleting…").

Main point row (`MainPointItem.tsx`):
- Expand button labels: "Expand main point" or "Collapse main point".
- Mark done (screen-reader label): Mark "{title}" done.
- Rename: "Rename main point" (icon), and the text "Rename" for screen readers.
- Delete: "Delete main point" (icon), and the text "Delete" for screen readers.
- Milestone line: "Milestone:" then the milestone text (when set).
- Button: "Generate subpoints", or "Regenerate subpoints" when there are some. While running: "Generating subpoints" (with a status announcement).
- Add field: placeholder "Add a subpoint manually…", button "Add subpoint".
- Regenerate confirmation (`MainPointItem.tsx`):
  - Title: "Replace the subpoints under “{title}”?"
  - Text: "This removes the {n} existing subpoint(s), including {n} marked done, and any you added by hand, then generates new ones. It cannot be undone." (the "including" part appears only when some are done).
  - Buttons: "Keep them" and the confirm action.

Subpoint row (`SubtopicItem.tsx`):
- Mark done (screen-reader label): Mark "{title}" done.
- Options menu: "Options for {title}". Inside it: "Add", "Rename", "Delete".
- Add subpoint under: "Add subpoint under {title}".
- Rename: "Rename {title}".
- Delete: "Delete {title}".
- Add field: placeholder "Add a subpoint…", button "Add".

Delete dialog for one point (`ConfirmDeleteDialog.tsx`):
- Title: "Delete “{title}”?"
- Text: "This removes the point and its subpoints. You can undo it for a few seconds afterwards." (the scope text "and its subpoints" is the default).
- Buttons: "Cancel", "Delete".

Mind map view (`mindmap/`):
- Map label: "Mind map of {subject}".
- Side panel title is the point title. Breadcrumb: "Main point" or the path joined by " › ".
- "Mark done" checkbox, with the word "Done".
- Button: "Generate subpoints" or "Add more subpoints". While running: "Generating…".
- "How many" number field (1 to 8), placeholder "AI picks" when "Best fit" is on.
- "Best fit (AI chooses how many)" checkbox (its screen-reader label: "Best fit: let the AI choose how many").
- "Focus" field, placeholder "Optional, e.g. practical exercises".
- Hint, when the point has children: "This point has {n} already. New points skip them. Add a focus to steer toward a different angle."
- Hint, with none: "Adds one level under this point. To go deeper, select a new point and generate again."
- Consent line: "Generating sends the roadmap subject, levels, persona, and existing point titles to an AI model."
- "Add a subpoint by hand" heading, placeholder "Subpoint title…", button "Add".
- Phone: "Nothing under this point yet.", "Close full map", "Branch" (breadcrumb label).

**States**

- Empty: "No main points yet" (list and map).
- Loading: the route's `loading.tsx` file (text not read).
- Error: messages appear near the top of the page or in the undo line, for example "That point no longer exists. Refresh the page and try again.", "Could not generate subpoints. Try again.", "Could not reach the server to generate subpoints. Try again.", "Could not copy. Check the browser's clipboard permission.", "Could not delete the roadmap. Try again.". The current change stays on screen.
- Saving: "Saving…". A failed save shows "Retry save".
- Success: the server copy replaces the shown roadmap once all saves finish.

**Actions**

- "Mark done" (Up next card) or the point checkbox: ticks the point and its branch. Undo: tick again.
- "Go to it" (Up next card): switches to the list view, expands the main point the target sits under, and highlights the target for 2.5 seconds (`FOCUS_HIGHLIGHT_MS`).
- Remove (point or subpoint): the point disappears at once and "Removed “{title}”." shows with "Undo" for 8 seconds. After that the removal is sent. Points with children are confirmed first (see the delete dialogs above). Undo: "Undo".
- Rename: edit in place, "Save name" or "Cancel edit" (Escape also cancels).
- "Generate subpoints": list view, replaces the children after the confirmation. Mind map: adds children, without replacing.
- "Copy as Markdown": copies the roadmap as a checklist. Nothing is saved.
- "Delete roadmap" → "Delete": removes the roadmap for good. The point removal waiting for its undo is dropped. No undo.
- "Retry save": saves the whole shown roadmap again.

**Data on this page:** see `data.md`.

---

## Keyboard and screen reader notes

- "Go to it" moves keyboard focus to the target point's checkbox and scrolls it into view (smoothly, unless the person prefers reduced motion).
- Status text ("Saving…", "Generating subpoints", "Removed …") uses live regions (`role="status"`). Errors use `role="alert"`.
