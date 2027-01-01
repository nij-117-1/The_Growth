# Focus session: requirements

Status meanings: Built (the code does it), Partial (part is done), Not built (asked for but absent), Unknown (checked by reading only, not run).

## Functional

- **FOCUS-FR-01** (Built): The learner can run a timed focus session for one task, with 10, 15, 25, or 45 minutes.
  - Acceptance: type a task, choose a length, press "Start"; the timer counts down from the chosen length.
  - Source: `webui/src/features/gym/focus/components/FocusTimer.tsx`, `lib/focus.ts` (`FOCUS_MINUTES`).

- **FOCUS-FR-02** (Built): "Start" is disabled until a task is typed.
  - Acceptance: with an empty task, "Start" is disabled.
  - Source: `FocusTimer.tsx` (`disabled={!task.trim()}`).

- **FOCUS-FR-03** (Built): The learner can count distractions during a session.
  - Acceptance: press "I got distracted"; the label's count goes up by one each time.
  - Source: `FocusTimer.tsx`.

- **FOCUS-FR-04** (Built): The learner can finish, say how it went, and save the session.
  - Acceptance: press "Finish", choose "Okay", press "Save session"; the status shows "Saved. Take a short break."; the session appears under "Recent sessions".
  - Source: `FocusTimer.tsx` (`save`), `actions.ts` (`saveFocusAction`), `page.tsx`.

- **FOCUS-FR-05** (Built): A running session survives a page reload.
  - Acceptance: start a session, reload the page; the timer and the distraction count return.
  - Source: `FocusTimer.tsx` (`useStoredText("gym.focus.running")`), `lib/focus.ts` (`parseRunning`).

- **FOCUS-FR-06** (Built): A session can be discarded without saving, after a second tap.
  - Acceptance: press "Discard this session" once; the label reads "Tap again to discard this session"; the second tap clears the run and nothing is saved.
  - Source: `FocusTimer.tsx`.

- **FOCUS-FR-07** (Built): A saved session can be deleted, after a second tap.
  - Acceptance: press "Delete" on a recent session; the label asks "Tap again to delete this session"; the second tap removes it from the list.
  - Source: `page.tsx` (`ConfirmButton`), `actions.ts` (`deleteFocusAction`).

- **FOCUS-FR-08** (Built): The last seven days of focus minutes are shown.
  - Acceptance: with a session saved today, "Last 7 days" shows minutes for today's bar.
  - Source: `lib/summary.ts` (`weekSummary`), `components/FocusWeek.tsx`.

- **FOCUS-FR-09** (Built): Recent tasks can be restarted with one tap.
  - Acceptance: with a saved session, a chip "Start again: {task}, {n} min" appears; pressing it starts a timer with that task.
  - Source: `lib/summary.ts` (`recentTasks`), `FocusTimer.tsx`.

- **FOCUS-FR-10** (Built): Saving the same run twice does not add a second entry.
  - Acceptance: the save action ignores a session whose id is already in the list.
  - Source: `actions.ts` (`saveFocusAction`, `added` check).

- **FOCUS-FR-11** (Built): A failed save keeps the running session for another try.
  - Acceptance: make the save fail; the message "Could not save. Your session is kept, so try again." shows and the timer stays in the finish state.
  - Source: `FocusTimer.tsx` (`save`).

- **FOCUS-FR-12** (Built): Saving records the session in the practice log and progress record.
  - Acceptance: after a save, the practice log and the progress record each have a new entry for the session.
  - Source: `actions.ts` (`logPractice`, `recordSession`).

- **FOCUS-FR-13** (Partial): Deleting a saved session also removes its activity entry.
  - Acceptance: the activity-log entry with key `gym:focus:{id}` is removed. The call sits in the same try block as the delete; a failure makes the action return not-ok. Whether the page shows that failure was not checked.
  - Source: `actions.ts` (`deleteFocusAction`), `webui/src/features/activity-log/lib/store.ts`.

## Non-functional

- **FOCUS-NFR-01** (Built, code only): The save and delete actions check the signed-in learner before any change.
  - Acceptance: each action calls `validateIdentity()` first.
  - Source: `actions.ts`, `page.tsx`.

- **FOCUS-NFR-02** (Built, code only): Input limits are enforced on the server.
  - Acceptance: a task over 200 characters, minutes outside 1 to 45, or distractions outside 0 to 999 are refused.
  - Source: `actions.ts` (zod schema), `lib/focus.ts`.

- **FOCUS-NFR-03** (Built, code only): Touch targets and the 16-pixel task field on touch sizes.
  - Acceptance: the buttons and the task field meet 44 pixels and 16 pixels.
  - Source: `FocusTimer.tsx` (`h-11`, `text-base`), `webui/src/app/(authenticated)/think/layout.tsx`.

- **FOCUS-NFR-04** (Unknown): Retention of saved sessions. The list is capped at 300 entries; no rule beyond the cap was found.
  - Acceptance: a written rule exists.
  - Source: `lib/focus.ts` (`FOCUS_LIMIT`).

- **FOCUS-NFR-05** (Unknown): Language. The interface is English only.
  - Acceptance: not tested.
  - Source: `FocusTimer.tsx`, `FocusWeek.tsx`, `page.tsx`.
