# Task of the Day: requirements

Status key: **Built** (the code does it), **Partial** (some of it is done), **Not built** (asked for but missing), **Unknown** (could not be confirmed by reading the code).

## Functional

- **DAILY-TASK-FR-01: Three choices per day.** Status: Built.
  - Acceptance: "Show me today's choices" shows up to three choices, one each of review, next step, and light day; each has a title, reason, steps, a self-check and minutes.
  - Source: `webui/src/features/practice/daily-task/lib/tasks.ts` (`cleanOptions`); `webui/src/features/practice/daily-task/lib/generate.ts`; `webui/src/features/practice/daily-task/components/DailyTaskPage.tsx`.

- **DAILY-TASK-FR-02: Fallback choices without AI.** Status: Built.
  - Acceptance: when the AI fails or is unavailable, the page shows basic choices under the heading "(basic choices: the AI was not available)", and a choice is still possible.
  - Source: `webui/src/features/practice/daily-task/lib/tasks.ts` (`basicOptions`); `webui/src/features/practice/daily-task/actions.ts` (`makeChoicesAction`).

- **DAILY-TASK-FR-03: Choose a task for today.** Status: Built.
  - Acceptance: "Choose this" makes the chosen choice today's open task; choices from an earlier day are refused with "Those choices have expired. Get new ones.".
  - Source: `webui/src/features/practice/daily-task/actions.ts` (`chooseTaskAction`).

- **DAILY-TASK-FR-04: One open task per day.** Status: Built.
  - Acceptance: choosing a task for today removes any other unfinished task for today.
  - Source: `webui/src/features/practice/daily-task/lib/tasks.ts` (`startTask`, `withdrawOpen`).

- **DAILY-TASK-FR-05: Pain question before choices.** Status: Built.
  - Acceptance: for subjects that are not knowledge subjects, the page asks "Anything hurting today?" with "none", "mild" and "sharp"; "mild" or "sharp" asks "Where does it hurt?". The server refuses an answer it does not recognise with "Say whether you have any pain today.". The page sends "none" by default.
  - Source: `webui/src/features/practice/daily-task/components/TaskFormCard.tsx`; `webui/src/features/practice/daily-task/actions.ts` (`guardPain`).

- **DAILY-TASK-FR-06: Sharp pain or red flags stop practice.** Status: Built.
  - Acceptance: a "sharp" answer, or a red-flag word in the "where" text, refuses choices with the rest message and removes today's unfinished task. The rest message is "No task today. Sharp pain means rest. If it persists or gets worse, see a doctor." for sharp pain, and the red-flag stop message for red flags.
  - Source: `webui/src/features/practice/daily-task/lib/tasks.ts` (`SHARP_PAIN_MESSAGE`); `webui/src/features/practice/martial-arts/lib/plan.ts` (`RED_FLAG_MESSAGE`, `hasRedFlag`).

- **DAILY-TASK-FR-07: Water and first-aid subjects get dry-land tasks only.** Status: Built.
  - Acceptance: for a water or first-aid subject, the page shows three fixed dry-land tasks under "(fixed dry-land choices, not written by AI)"; no AI call is made; the "adjust" actions are refused.
  - Source: `webui/src/features/practice/daily-task/lib/tasks.ts` (`supervisedOptions`); `webui/src/features/practice/daily-task/actions.ts`.

- **DAILY-TASK-FR-08: Mark done with a feel.** Status: Built.
  - Acceptance: "Done" needs one of "easy", "right" or "hard"; the task is then marked done, the person sees "Done for today", and the minutes are saved to the Practice Log.
  - Source: `webui/src/features/practice/daily-task/components/CurrentTask.tsx`; `webui/src/features/practice/daily-task/actions.ts` (`finishTaskAction`).

- **DAILY-TASK-FR-09: Skip today.** Status: Built.
  - Acceptance: "Skip today" marks the task skipped, shows "Skipped for today", and writes nothing to the Practice Log.
  - Source: `webui/src/features/practice/daily-task/components/CurrentTask.tsx`; `webui/src/features/practice/daily-task/actions.ts`.

- **DAILY-TASK-FR-10: Done is saved once.** Status: Built.
  - Acceptance: a repeated "Done" for the same task does not add a second Practice Log session (the session has a fixed id per task).
  - Source: `webui/src/features/practice/daily-task/actions.ts` (`finishTaskAction`, session id `daily-<task id>`).

- **DAILY-TASK-FR-11: Last five tasks.** Status: Built.
  - Acceptance: the history shows at most five tasks, newest first, each with its status ("Done, felt <feel>", "Done", "Skipped", "To do today" or "Not done") and its note.
  - Source: `webui/src/features/practice/daily-task/components/TaskHistory.tsx`; `webui/src/features/practice/daily-task/lib/tasks.ts` (`HISTORY_SIZE`).

- **DAILY-TASK-FR-12: Repeat a past task.** Status: Built.
  - Acceptance: "Repeat" sets the same task up again for today, without an AI call.
  - Source: `webui/src/features/practice/daily-task/actions.ts` (`repeatTaskAction`).

- **DAILY-TASK-FR-13: Easier or harder version.** Status: Built.
  - Acceptance: "Easier" or "Harder" asks for one adjusted choice based on the past task; if the AI is not available, the change is refused with "The AI is not available, so this task cannot be changed. You can still repeat it.".
  - Source: `webui/src/features/practice/daily-task/actions.ts` (`makeChoicesAction` with an adjustment); `webui/src/features/practice/daily-task/components/TaskHistory.tsx`.

- **DAILY-TASK-FR-14: Seven-day strip.** Status: Built.
  - Acceptance: the "Last 7 days" strip shows one tile per day with done, skipped, to-do or no-task status, and "N of 7 done"; the footnote says an older day can show as no task because only five tasks are kept.
  - Source: `webui/src/features/practice/daily-task/lib/week.ts` (`lastSevenDays`); `webui/src/features/practice/daily-task/components/WeekStrip.tsx`.

- **DAILY-TASK-FR-15: Per-subject state.** Status: Built.
  - Acceptance: choices, history and settings belong to the active subject; switching subjects shows that subject's state, and other subjects' records are not changed.
  - Source: `webui/src/features/practice/daily-task/lib/scope-records.ts`; `webui/src/features/practice/daily-task/lib/store.ts`.

- **DAILY-TASK-FR-16: No subject, no task.** Status: Built.
  - Acceptance: with no active master subject, the page shows "No master subject yet" with a link to the Learn page, and no action can make a task.
  - Source: `webui/src/features/practice/daily-task/components/DailyTaskPage.tsx`; `webui/src/features/practice/daily-task/actions.ts` (`NO_SUBJECT`).

- **DAILY-TASK-FR-17: Sign-in required.** Status: Built.
  - Acceptance: opening `/create/daily-task` while signed out sends the person to `/login`.
  - Source: `webui/src/features/practice/daily-task/lib/page-data.ts`; `webui/src/features/identity/lib/auth-guard.ts`.

- **DAILY-TASK-FR-18: The pain place text is not stored.** Status: Built.
  - Acceptance: the pain place text is not stored with the task; only the pain level is kept.
  - Source: `webui/src/features/practice/daily-task/actions.ts`; `webui/src/features/practice/daily-task/lib/tasks.ts`.

- **DAILY-TASK-FR-19: Write the activity entry for a done task.** Status: Built.
  - Acceptance: a done task adds one activity entry labelled "Task of the Day", with an area from the subject kind.
  - Source: `webui/src/features/practice/daily-task/actions.ts` (`recordActivity`).

- **DAILY-TASK-FR-20: Practice Log full.** Status: Partial.
  - Acceptance: when the Practice Log is full, "Done" is refused with "Your practice log is full. Delete old entries first."; the task stays open. The catalogue does not say what happens to the task; the code keeps it open.
  - Source: `webui/src/features/practice/daily-task/actions.ts` (`finishTaskAction`).

## Non-functional

- **DAILY-TASK-NFR-01: Safety language.** Status: Built.
  - Acceptance: the pain note says "Chest pain, dizziness, fainting, breathlessness or a recent knock to the head: do not practise, get medical advice."; the AI is told not to diagnose and to keep pain cases gentle.
  - Source: `webui/src/features/practice/daily-task/components/TaskFormCard.tsx`; `webui/src/features/practice/daily-task/lib/generate.ts` (`INSTRUCTIONS`).

- **DAILY-TASK-NFR-02: AI labels and disclosure.** Status: Built.
  - Acceptance: the choices heading says "(written by AI)" when it is; the form note says what goes to the model.
  - Source: `webui/src/features/practice/daily-task/components/DailyTaskPage.tsx`; `webui/src/features/practice/daily-task/components/TaskFormCard.tsx`.

- **DAILY-TASK-NFR-03: Keep input on failure.** Status: Built.
  - Acceptance: a failed action shows its message and keeps the settings and note as typed; the page then reloads the server data.
  - Source: `webui/src/features/practice/daily-task/components/DailyTaskPage.tsx` (`run`).

- **DAILY-TASK-NFR-04: Retention.** Status: Partial.
  - Acceptance: the task history is limited to five per subject; the Practice Log and activity entries are kept until deleted elsewhere. No retention period is set.
  - Source: `webui/src/features/practice/daily-task/lib/tasks.ts` (`HISTORY_SIZE`).

- **DAILY-TASK-NFR-05: Language.** Status: Unknown.
  - Acceptance: all on-screen text is English; no translation layer was found in the files read. The AI's language was not checked.
  - Source: `webui/src/features/practice/daily-task/components/DailyTaskPage.tsx`.
