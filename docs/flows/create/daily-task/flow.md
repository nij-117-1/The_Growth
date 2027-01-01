# Task of the Day: flow

## Steps

1. **Open the page.** The person opens `/create/daily-task`. The page shows today's state for the active subject: today's task if one is open, a finished card if today is done or skipped, or the form with the choices.
2. **Answer the pain question** (for subjects that ask it). "none" is the default. Choosing "mild" asks where; choosing "sharp" stops today's practice.
3. **Set the settings** (optional). The settings are under "Your settings": level, minutes, focus, what the person has, and custom instructions. They are kept for the subject.
4. **Get choices.** The person taps "Show me today's choices". The page shows three choices (review, next step, light day) with "Show the steps" and "Choose this".
5. **Choose one.** The chosen task becomes today's task.
6. **Finish.** The person chooses how it felt ("easy", "right", or "hard"), optionally writes a note, then taps "Done" (saved to the Practice Log) or "Skip today".
7. **Repeat or adjust** (optional). In "Last 5 tasks", the person can repeat a past task, or ask for an easier or harder version of it.

**Branches**

- No active master subject → "No master subject yet" and a link to `/learn`.
- Subject name contains "box" → a link to the Boxing Coach.
- Subject matches a risk category → a safety card above the form.
- Pain "sharp" (or a red-flag symptom in the "where" text) → "Rest today", no choices, today's unfinished task is removed.
- Water or first-aid subject → fixed dry-land choices with the heading "(fixed dry-land choices, not written by AI)".
- AI not available → basic choices with the heading "(basic choices: the AI was not available)".
- Knowledge subject → no pain question, and the done task is logged as "study".
- Choices for an earlier day → not shown; the page asks for new choices.

## Page: Task of the Day

**Identity**

- Route: `/create/daily-task`.
- Source: `webui/src/app/(authenticated)/create/daily-task/page.tsx` (server page, always dynamic), with `webui/src/features/practice/daily-task/components/DailyTaskPage.tsx` (client).
- Route group `(authenticated)` removed from the URL.
- Metadata title: "Task of the Day | Create"; description: "One small practice task for your subject today, with your last five tasks."

**Purpose**

Give the person one small, safe practice task for today, and keep a short record of what they did.

**Layout regions**

1. Header: the title and description, and the link to Boxing Coach (when it applies).
2. Safety card (when the subject matches a risk category).
3. Error line or busy line (when they apply).
4. Main column: today's task or the finished card; the choices (when offered); the form (pain question, settings, submit).
5. Side column (from `lg`): the seven-day strip, then the last five tasks.

**On-screen text**

Source: `webui/src/features/practice/daily-task/components/DailyTaskPage.tsx`, `TaskFormCard.tsx`, `CurrentTask.tsx`, `FinishedTask.tsx`, `TaskHistory.tsx`, `WeekStrip.tsx`, `TaskDetails.tsx`, `shared.ts`, and the action messages in `webui/src/features/practice/daily-task/lib/tasks.ts` and `actions.ts`.

- **No subject (region 1 and body):**
  - Title "Task of the Day"; description "One small practice task for your subject, every day.".
  - Empty state title "No master subject yet"; text "Choose a master subject first, such as “Karate” or “Guitar”, on the Learn page. Tasks are saved per subject."; button "Go to the Learn page".
- **With a subject (region 1):**
  - Description: "One small task for <subject name>." and, for subjects that ask about pain, " Stop if something hurts. This app cannot see you practise.".
  - Boxing link (name contains "box"): "For a full boxing session, open Boxing Coach".
- **Pain question (region 4, subjects that ask it):**
  - Legend "Anything hurting today?"; three choices shown as "none", "mild", "sharp" (lower case on screen).
  - When "mild" or "sharp" is picked: label "Where does it hurt?".
  - Note: "Chest pain, dizziness, fainting, breathlessness or a recent knock to the head: do not practise, get medical advice.".
  - When "sharp": "Do not practise with sharp pain. Rest today, and see a doctor if it is severe or does not settle.".
- **Settings (region 4):** disclosure "Your settings" with a summary line (level, minutes, focus).
  - "Your level" select: "Complete beginner", "Some experience", "Intermediate", "Advanced".
  - "Minutes" choices: 5, 10, 20, 30 (each read out as "minutes").
  - "Focus (optional)" with placeholder "For example: kicks, rhythm".
  - "What you have (optional)" with placeholder "For example: small room, acoustic guitar".
  - "Custom instructions (optional)" with placeholder "For example: no jumping".
- **Submit:** "Show me today's choices" (or "Rest today" when the pain is sharp). Under it: "Choices are written by AI. It receives these answers, your last 5 tasks, recent practice log notes and your subject profile, including any injuries listed there.".
- **Choices (region 4):**
  - Heading "Pick one", with "(written by AI)", "(basic choices: the AI was not available)", or "(fixed dry-land choices, not written by AI)" after it.
  - Each choice: its kind ("Review", "Next step", "Light day") and "about N min"; its title; its reason; a "Show the steps" disclosure; a "Choose this" button.
- **Today's task (region 4):**
  - Line "Today's task · about N min"; the title; the numbered steps; "Check yourself:" and the self-check.
  - Legend "How it went"; "How did it feel?"; the feel choices "easy", "right", "hard".
  - Label "Note (optional)".
  - Buttons "Done" and "Skip today".
  - Hint: "Done saves N minutes to your Practice Log." after a feel is chosen, or "Choose how it felt to mark it done." before.
- **Finished card (region 4):**
  - Done: heading "Done for today"; text "N minutes are saved to your Practice Log, marked <feel>. Get new choices below if you want more, or stop here."; link "Open your Practice Log".
  - Skipped: heading "Skipped for today"; text "Skipping is fine. Get new choices below, or come back tomorrow.".
- **Last 5 tasks (region 5):** heading "Last 5 tasks". Empty: "No tasks yet" with "Your chosen tasks appear here, newest first. For example: “Review the last thing you practised”, about 10 minutes, with three short steps.". Each task: the title; a status line: "Done, felt <feel>", "Done", "Skipped", "To do today", or "Not done". Buttons: "Repeat" (not for today's open task), "Easier", "Harder". Notes show as "Your note: …".
- **Seven-day strip (region 5):** heading "Last 7 days"; "N of 7 done"; a list "Last 7 days, oldest first"; a footnote "Check: done. Dash: skipped. Circle: to do. Counted from your last 5 tasks, so an older day can show as no task.".
- **Busy lines (region 3):** "Refreshing your task…", "Switching to your new subject…", "Writing today's choices from your last 5 tasks…", "Writing a new version of that task from your last 5 tasks…", "Saving your choice…", "Saving to your Practice Log…", "Saving…", "Setting the task up again…".

**States**

- **Empty:** no task today → the form and choices (or "No tasks yet" in the history).
- **Loading:** a loading line with the busy text above; the form and buttons are disabled; the input stays on screen.
- **Error:** a red alert line. Messages (from the actions and the page):
  - "Choose a master subject first from the Learn page."
  - "Say whether you have any pain today."
  - "Choose your level and time."
  - "That task is no longer there. Reload the page."
  - "Those choices have expired. Get new ones."
  - "You reported pain. Get new choices first."
  - "You reported pain. Get new, gentler choices instead."
  - "Say how it felt: easy, right or hard."
  - "Your practice log is full. Delete old entries first."
  - "The AI is not available, so this task cannot be changed. You can still repeat it."
  - "This skill has fixed dry-land tasks only. Practical steps need an instructor."
  - Generic: "Could not load your task.", "Could not make today's choices.", "Could not save your choice.", "Could not repeat the task.", "Could not save the task.", and "Could not reach the server. Check your connection and try again.".
  - Input is kept on every error.
- **Success:** the page shows the fresh data from the server (the new choices, the chosen task, or the finished card).

**Actions**

- Pain answer: sets the pain level; a "sharp" answer hides the choices and changes the submit label to "Rest today".
- "Show me today's choices": asks for three choices (or one adjusted choice). No confirmation.
- "Choose this": makes that choice today's task. Needs the choices still to be for today.
- "Done": needs a feel; saves to the Practice Log and the activity log; the task is then finished.
- "Skip today": marks today's task skipped. No confirmation; nothing goes to the Practice Log.
- "Repeat": sets the same task up again for today.
- "Easier" / "Harder": asks for one adjusted version of that task.
- "Open your Practice Log": opens `/organise/practice-log`.

**Data on this page**

See [data.md](data.md).

## Open questions

- Whether "Skip today" can be undone is not stated in the code; the status is final once set (the action only changes open tasks).
- The Boxing Coach link matches the word "box" in the subject name; other names are not matched.
- The content of the risk safety cards was not reviewed for accuracy.
- Phone layout was read from class names, not rendered.
