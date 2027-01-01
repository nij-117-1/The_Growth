# Task of the Day: architecture

Task of the Day keeps one small task per subject per day. The server holds the person's state, checks pain and safety rules, asks the AI for three choices when needed, and writes the practice record. The browser shows the page and sends the person's answers.

## The parts

- **Route page** (`webui/src/app/(authenticated)/create/daily-task/page.tsx`): a server page, always rendered per visit. Loads the page data and passes it to the screen.
- **Page data** (`webui/src/features/practice/daily-task/lib/page-data.ts`): server-only entry. Checks the sign-in and calls the loader.
- **Loader** (`webui/src/features/practice/daily-task/lib/data.ts`): server-only. Reads the active subject, today's date, the saved form for the subject, today's choices (only if they are for today), and the last five tasks. Sets the form defaults: the level from the subject profile, 10 minutes, no focus, the equipment from the subject profile, no custom instructions.
- **Screen** (`webui/src/features/practice/daily-task/components/DailyTaskPage.tsx`): client. Holds the form, the pain answer, the last result, and the busy label. Calls the actions and replaces its data with each result.
- **Form card** (`webui/src/features/practice/daily-task/components/TaskFormCard.tsx`): the pain question, the settings disclosure, and the submit button.
- **Current task** (`webui/src/features/practice/daily-task/components/CurrentTask.tsx`): today's task with the feel choice, the note, and Done or Skip.
- **Finished card** (`webui/src/features/practice/daily-task/components/FinishedTask.tsx`): the "Done for today" or "Skipped for today" card.
- **Choice details** (`webui/src/features/practice/daily-task/components/TaskDetails.tsx`): the numbered steps and the self-check line.
- **History** (`webui/src/features/practice/daily-task/components/TaskHistory.tsx`): the last five tasks, with Repeat, Easier and Harder.
- **Seven-day strip** (`webui/src/features/practice/daily-task/components/WeekStrip.tsx`): one tile per day.
- **Shared look** (`webui/src/features/practice/daily-task/components/shared.ts`): card, button, field, and choice classes.
- **Task rules** (`webui/src/features/practice/daily-task/lib/tasks.ts`): pure. Defines the state, the form and pain checks, the defaults for each kind of subject, the fixed choices for no-AI and dry-land cases, the cleaning of the AI's choices, and the rule that a new task replaces an open one.
- **Seven-day rule** (`webui/src/features/practice/daily-task/lib/week.ts`): pure. Works out each day's status from the last five tasks.
- **Actions** (`webui/src/features/practice/daily-task/actions.ts`): server actions for load, make choices, choose, repeat, and finish. Each checks the sign-in, reads the active subject, and returns fresh data.
- **AI writer** (`webui/src/features/practice/daily-task/lib/generate.ts`): server-only. Builds the instructions and input, makes the structured AI call, and cleans the result. Returns nothing on failure.
- **State store** (`webui/src/features/practice/daily-task/lib/store.ts`) and **per-subject records** (`webui/src/features/practice/daily-task/lib/scope-records.ts`): server-only reads and locked writes of each subject's state.
- **Practice Log store** (`webui/src/features/practice/practice-log/lib/store.ts`): writes the done task as a session.
- **Activity log store** (`webui/src/features/activity-log/lib/store.ts`): writes one activity entry per done task.
- **Safety rules** (`webui/src/features/master-subject/lib/risk.ts`, `webui/src/features/practice/martial-arts/lib/plan.ts`): the risk category of a subject, the red-flag symptom check, and the safe-text cleaner used for physical subjects.

## Server and browser split

- **Server:** the state, the pain and red-flag rules, the AI choices, the fixed choices, the Practice Log and the activity log. The actions that make, choose, or repeat a task re-check the pain answer before they change anything.
- **Browser:** the form, the pain answer, the feel choice, and the note. The browser cannot save a task without a choice from the server; it sends the choice's id.

Why it matters: the server refuses a choice when the offer has expired or when the pain answer changed after the offer, so the person never starts a task the rules would not allow.

## The AI choices

The writer sends the model:

- a random variation seed;
- the level, minutes, focus, equipment, and custom instructions from the form;
- the pain today (none, or the level and where it hurts);
- the last five tasks, newest first, with their status, feel, and note;
- the five most recent Practice Log sessions of the subject (focus and notes);
- for an adjustment, the task to change and the direction.

The model must return choices with a kind ("review", "next", or "light"), a title, a reason, two to five steps, and a self-check. The app then:

- keeps one choice per kind (one choice only when adjusting);
- sets the minutes (the light day always 5);
- for physical and mixed subjects, cleans each text line with the safe-text rule;
- returns nothing if no choice is usable, and the app then uses the fixed choices.

The instructions ask the model not to tell the person to find a teacher or a partner, to give a self-check they can do alone, and to keep pain cases gentle (not naming any treatment).

## Request paths

```
Open the page
  → route (server) → page data → checks sign-in → loads the subject's state
  → screen (browser) shows the pain question, settings, choices or today's task
Get today's choices
  → form (browser) → makeChoicesAction (server) → checks sign-in and pain
  → water or first-aid subject: fixed choices only, saved as the offer
  → otherwise: AI choices (or fixed choices when the AI fails) → saved as the offer
  → returns fresh data
Choose one
  → chooseTaskAction (server) → checks pain again → the offer must be today's
  → saves the task as open for today (replaces any other open task for today)
Done (with feel) or Skip
  → finishTaskAction (server) → done: writes the Practice Log session (fixed id per task)
    and one activity entry; skipped: no log entry → marks the task as finished
Repeat / Easier / Harder
  → repeatTaskAction (no AI) or makeChoicesAction with an adjustment (AI, one choice)
```

## Connections to other apps

- **Learn** (`/learn`): chooses the master subject that every task is kept under.
- **Practice Log** (`/organise/practice-log`): receives the done tasks as sessions; linked from the finished card.
- **Activity log** (see [activity-log](../../personal/activity-log/README.md)): one entry per done task.
- **Boxing Coach** (`/wellbeing/martial-arts`): linked when the subject name contains "box".
- **Craft Studios** (`/create/studio/music`): links to this page from the Music related tools.

## AI and external calls

**What runs on the server**

- One structured AI call per choices request (and one per adjustment). Temperature 0.7, up to 1500 output tokens. If the call fails, the page falls back to the fixed choices (or, for an adjustment, refuses the change).

**What user data is sent**

- The form answers, the pain answer (and where it hurts, as typed), the last five tasks with their notes, the five most recent practice session notes, and the subject's profile (level, goals, injuries, and limits), which the shared learning runner adds to the request.

**What comes back**

- Up to three choices, each checked and cleaned as described above.

**What the person sees on failure**

- The AI fails: "(basic choices: the AI was not available)" is shown in the choices heading, and the fixed choices are offered.
- An adjustment when the AI is down: "The AI is not available, so this task cannot be changed. You can still repeat it."
- Choices request failure: "Could not make today's choices."

**Labels**

- The choices heading says "(written by AI)" when the AI wrote them.
- The form note says: "Choices are written by AI. It receives these answers, your last 5 tasks, recent practice log notes and your subject profile, including any injuries listed there."

`eu-compliance-review` applies: health-related answers (pain, injuries) are personal health information sent to the AI model, and they are stored per subject. The app has a disclaimer on red-flag symptoms.

Architecture overview for the whole webui: [docs/webui/architecture.md](../../../webui/architecture.md).
