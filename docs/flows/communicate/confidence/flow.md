# Confidence Builder: flow

## Pages in order

1. Home (route `/communicate/confidence-builder`), Task sets tab. The next step is shown at the top if there is one. Below it are the saved task sets.
   - Branch: no sets yet: the "How it works" help and an example are shown.
   - Branch: every task in the sets has been tried: a message offers a new task set.
   - Branch: a round is open: the round card replaces the next-step card.
2. New task set (route `/communicate/confidence-builder/new`). The person picks an area and a comfort level, optionally adds details, and presses "Create tasks". The set is saved only when the tasks come back.
3. Task set (route `/communicate/confidence-builder/<id>`). The person sees the tasks of one set, starts one, can ask for different tasks, or deletes the set.
4. Round (on the home page). The person rates confidence before, does the task, rates after, and saves the round with an optional reflection. Then the saved message appears and the next step is offered.
5. History tab (home page). Finished rounds, with a summary; the person can change a note or delete an entry.

## Page spec: Confidence Builder home (route `/communicate/confidence-builder`)

### Identity

- Route: `/communicate/confidence-builder`.
- Source: `webui/src/app/(authenticated)/communicate/confidence-builder/page.tsx` (server route, renders the client component) and `webui/src/features/practice/confidence-builder/components/ConfidenceBuilderPage.tsx` (client component, marked `"use client"`).
- Route group: `(authenticated)`, not part of the URL.

### Purpose

Show the next small task, the saved task sets, and the person's history of finished tasks.

### Layout regions

1. Heading row: the title, the header text, and the "New task set" button (hidden until the first set loads, and shown in a row with the title on phones).
2. Round card (when a round is open), or the error line for the log.
3. Saved message (after a round is saved).
4. Next-step card (when a task is ready to start).
5. "All tried" message (when every task has been tried).
6. Set-loading error (with retry).
7. Tabs: "Task sets" and "History".
8. Task sets tab: the "How it works" help or the set cards, in a grid on wider screens.
9. History tab: the history panel.

### On-screen text

Heading and header (`ConfidenceBuilderPage.tsx`):

- Title: "Confidence Builder"
- Header text: "Confidence grows by doing. Try one small real-life task at a time and see how your rating changes."
- Button: "New" (on phones, "New task set" with the last two words hidden visually); link to `/communicate/confidence-builder/new`.

Saved message (after a round):

- "Saved. You did it: <task title>"
- "Confidence <before> → <after> of 5." followed by "That is real progress." (when the rating rose) or "Trying counts, even when the rating does not move yet."
- When there is a next step: "Your next step is right below." When there is none: button "Get new tasks".

Next-step card:

- Small label: "Your next step · <area name>"
- Button: "Start this task" (while starting: "Starting…"). The button's screen-reader label is "Start this task: <task title>".
- Text: "You rate your confidence before and after. Starting only saves this round to your own progress."

All tried:

- "You have tried every task in your sets"
- "Get a new set when you are ready for the next area."
- Button: "New task set"

Tabs:

- "Task sets"
- "History" and, when there are entries, a count in brackets, for example "History (3)".

Help when there are no sets:

- "How it works"
- Numbered steps: "Pick an area, such as speaking up, and get a few small tasks." · "Start one, rate your confidence, then try it for real." · "Rate again and watch your progress add up."
- Example card: label "Example · Speaking up", task "Ask one question in your next team meeting.", and "You rate how confident you feel, ask the question, then rate again. Even a 2 to 3 move counts."
- Button: "Get your first tasks"

Set cards (one per saved set):

- Title: the focus area name (for example "Speaking up").
- Line: "<comfort> comfort · <n> task(s) · Updated <date>"
- Optional line: "Coming up: <situation>"

Loading and errors:

- "Loading your task sets…" · "Loading your history…"
- "Your task sets could not be loaded. " followed by the server message, with a retry button.

States:

- Empty: the help and example above, and the "Get your first tasks" button.
- Loading: the loading messages above. The page keeps its header.
- Error: the error line with retry (sets) or the error message (log). The typed text is not shown here.
- Success: the saved message and the next-step card, with the next actions above.

Actions:

- "Start this task": starts the round (only when no round is open).
- Round card: rate (before, then after), mark done, save with an optional reflection, plan a day, or drop the round. The card's labels were not read (`ActiveRound.tsx`).
- "Get new tasks" and "New task set": open the new set page.

## Page spec: New task set (route `/communicate/confidence-builder/new`)

### Identity

- Route: `/communicate/confidence-builder/new`.
- Source: `.../confidence-builder/new/page.tsx` (route) and `webui/src/features/practice/confidence-builder/components/ConfidenceCreatePage.tsx` (client component).
- The page title is set to "New task set".

### Purpose

Collect an area, a comfort level and optional details, and ask the model for small tasks.

### Layout regions

1. Back link: "Confidence Builder" (returns to the home page).
2. Heading and intro.
3. The form card: the area choice, the comfort choice, "Add details (optional)", and the submit area.

### On-screen text

- Back link: "Confidence Builder"
- Heading: "New task set"
- Intro: "Answer two questions and get 3 to 5 small, real-world tasks to try."
- Area label: "Where do you want to feel more confident?" Custom-area placeholder: "e.g. presenting to the board". Choices include "Surprise me" (hint "We pick one area for you when you create tasks.") and the preset areas: "Speaking up", "Asking for help", "Sharing ideas", "Deciding", "Everyday talk", "Listening", "Saying no", "Thanking", "Reconnecting".
- Area error: "Pick an area above, or type your own."
- Comfort label: "How comfortable do you feel with this now?" Choices: "Low" ("Just starting out. Tasks will be very small."), "Medium" ("Some comfort. Tasks take a gentle step up."), "High" ("Fairly comfortable. Tasks can stretch you more.").
- Details summary: "Add details (optional)"
- Details fields: "Something coming up" (placeholder "e.g. Team meeting on Thursday"), "Limits or preferences" (placeholder "e.g. Keep tasks at home or online").
- Submit button: "Create tasks" (while working: "Creating tasks…").
- While working: "Writing your tasks. This can take a little while, so stay on this page."
- Note under the button: "What you enter here (the area, your comfort level, and any details) is sent to an AI model to write the tasks. Check them before you act on them."
- Fallback error: "Could not reach the server. Your answers are kept. Try again." (when the server does not respond); other errors show the server's message.

States:

- Empty: the form with "Surprise me" as the area, "Low" as the comfort level, and empty details.
- Loading: the button and the status line name the step. The form is kept.
- Error: the message is shown by the form, and the text is kept in the form.
- Success: the page opens the new set at `/communicate/confidence-builder/<id>`.

Actions:

- "Create tasks": asks the model for tasks, then saves the set. The draft is cleared after success.
- Links from a set page ("Try <level> comfort") open this page with the area and comfort filled in.

## Page spec: Task set (route `/communicate/confidence-builder/<id>`)

### Identity

- Route: `/communicate/confidence-builder/[id]` (the `id` comes from the address).
- Source: `.../confidence-builder/[id]/page.tsx` (route, which sets the page title "Task set") and `webui/src/features/practice/confidence-builder/components/ConfidenceSetPage.tsx` (client component).

### Purpose

Show the tasks in one saved set, let the person start one, get different tasks, or delete the set.

### Layout regions

1. Back link: "Confidence Builder".
2. Heading: the area name, the header text, and the "Coming up" line when set.
3. Notices: the round-in-progress notice, the log error, the comfort step-up offer.
4. Task cards (one per task), then the coach note.
5. Messages for errors and for regeneration.
6. Footer: "Get different tasks" (two-tap) and delete.

### On-screen text

- Back link: "Confidence Builder"
- Header text: "Small confidence tasks for one area. Start a task and rate your confidence before and after."
- Under the heading: "Start just one. These are AI-generated suggestions from the area, comfort level, and details you gave, so skip any that do not feel right." (shown when there are tasks)
- Round notice: "Finish or drop <task title> before you start another." with the button "Go to it".
- Comfort step-up offer: "Your ratings in this area are rising: <n> tasks finished, +<gain> on average. Ready to aim a little higher?" with the button "Try <level> comfort".
- No tasks: "No tasks returned", with the text "Use Get different tasks below to try again. For example, under Speaking up, a task might be "Ask one question in your next team meeting.""
- Coach note: label "AI coach note: " followed by the note text.
- Regeneration: "Writing new tasks. This can take a little while, so stay on this page."
- Footer button: "Get different tasks" (while working: "Creating tasks…"), and on the second tap: "Tap again to replace these tasks".
- Delete failure: "Could not reach the server. Nothing was deleted." (when the server is not reachable); other errors show the server's message.
- Not found: "This task set could not be found"; load failure: "This task set could not be loaded"; button "Back to task sets".
- Loading: "Loading this task set…"

Each task card (`ConfidenceSetPage.tsx` line 239): the "Start this task: <task title>" button. The card's other text (reason, steps, success sign) is shown by the shared pieces in `ActiveRound.tsx` (`NumberedSteps`, `SuccessSign`) and was not read.

States:

- Empty: "No tasks returned" with the hint above.
- Loading: "Loading this task set…"
- Error: the message and the back button.
- Success: the task cards, the coach note, and the footer.

Actions:

- Start a task: starts the round (only when no round is open), then opens the home page.
- "Get different tasks": asks for new tasks for the same area (two taps). The old tasks are replaced.
- Delete: removes the set and returns to the home page.

Data on these pages: see [data.md](data.md).

## Open questions

- The history panel's text and the round card's text were not read (`HistoryPanel.tsx`, `ActiveRound.tsx`).
- The delete confirm on the set page was not read in full.
- The trend rule for the comfort offer is taken from the constants in `ConfidenceSetPage.tsx` (three finished tasks and a gain of at least one); the trend function itself was not read.
