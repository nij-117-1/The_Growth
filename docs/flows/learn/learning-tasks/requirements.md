# Learning Tasks: requirements

Status key: Built, Partial, Not built, Unknown. Source paths are under `webui/src/`.

## Functional requirements

- **LTASKS-FR-01 (Built):** The learner can add their own task to the list for the current subject.
  - Acceptance: typing in "Add your own task" and adding shows the task in My Tasks.
  - Source: `features/learning/learning-tasks/components/LearningTaskListPage.tsx`, `lib/store.ts`.
- **LTASKS-FR-02 (Built):** Tasks can be marked done or open, expanded, and removed.
  - Acceptance: marking a task done changes its status; Remove deletes it.
  - Source: `components/LearningTaskRow.tsx`, `components/TaskDetails.tsx`, `actions.ts`.
- **LTASKS-FR-03 (Built):** The AI can generate tasks toward a goal, with mentor feedback.
  - Acceptance: with the form complete and the model working, "Generate tasks" shows a batch and the feedback.
  - Source: `actions.ts` (`generateLearningTasks`), `lib/schema.ts`, `components/GenerateTasksPage.tsx`.
- **LTASKS-FR-04 (Built):** Generated tasks are not kept until the learner selects and adds them.
  - Acceptance: after generating, My Tasks is unchanged; "Add N tasks" moves the selected tasks.
  - Source: `actions.ts` (`addGeneratedTasks`), `components/CandidateRow.tsx`.
- **LTASKS-FR-05 (Built):** The generator requires a subject and a goal.
  - Acceptance: with either empty, the page shows "Add a subject and a goal to generate tasks."
  - Source: `components/GenerateTasksPage.tsx`.
- **LTASKS-FR-06 (Built):** The number of tasks is limited to 1 to 10 on both the generator and the Task Guide.
  - Acceptance: the count field has a minimum of 1 and a maximum of 10.
  - Source: `components/GenerateTasksPage.tsx` (`MAX_TASKS`), `features/learning/guides/components/pages/GuideTaskPage.tsx`.
- **LTASKS-FR-07 (Built):** The list and the generator draft are kept for each master subject.
  - Acceptance: tasks saved under one subject do not show under another.
  - Source: `lib/store.ts` (filter by subject).
- **LTASKS-FR-08 (Built):** Filter and sort are available on My Tasks; moving tasks needs "Saved order".
  - Acceptance: the note "Moving tasks works with All tasks shown in Saved order." is shown under the list.
  - Source: `components/LearningTaskListPage.tsx`.
- **LTASKS-FR-09 (Built):** The generator draft is saved as the learner types.
  - Acceptance: the status shows "Saving draft…" then "Draft saved".
  - Source: `components/GenerateTasksPage.tsx`, `actions.ts` (`saveLearningTaskDraft`).
- **LTASKS-FR-10 (Built):** The Task Guide gives mentor feedback and tasks toward a goal.
  - Acceptance: with the form complete, "Generate Tasks" shows the feedback summary and task cards with "Learning outcomes:".
  - Source: `features/learning/guides/actions/task.ts`, `features/learning/guides/lib/generate.ts`, `components/results/GuideTaskResult.tsx`.
- **LTASKS-FR-11 (Unknown):** The Task Guide adds its tasks to My Tasks, as its description says.
  - Acceptance: a Task Guide task can be added to My Tasks. No add control was found in the Task Guide files read. Confirm before relying on it.
  - Source: `features/learning/guides/components/pages/GuideTaskPage.tsx` (description text).

## Non-functional requirements

- **LTASKS-NFR-01 (Built):** The user must be signed in for every action.
  - Acceptance: each action reads the identity on the server.
  - Source: `features/learning/learning-tasks/actions.ts`, `features/learning/guides/actions/task.ts`.
- **LTASKS-NFR-02 (Built):** AI output is labelled and the disclosure says what is sent.
  - Acceptance: "AI-generated" and "AI writes these tasks. Your subject, goal, level and instructions are sent to an AI model to create them." are shown on Generate Tasks; "Your entries are sent to an AI model." on the Task Guide.
  - Source: `components/GenerateTasksPage.tsx`, `GuideTaskPage.tsx`.
- **LTASKS-NFR-03 (Built):** A failed save reloads the list and says so.
  - Acceptance: "Your last change wasn't saved. The list was reloaded." is shown.
  - Source: `components/LearningTaskListPage.tsx`.
- **LTASKS-NFR-04 (Unknown):** Retention of the list, the drafts, and the AI replies.
  - Acceptance: a written retention rule exists. Not found in the code read.
- **LTASKS-NFR-05 (Unknown):** Phone layout and keyboard use in a real browser.
  - Acceptance: a manual test. Not run.
