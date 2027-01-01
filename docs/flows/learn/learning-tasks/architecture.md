# Learning Tasks: architecture

## The parts

- **Hub page** (`webui/src/app/(authenticated)/learn/tasks/page.tsx`, server route): sets the title and renders the hub inside a `Suspense` boundary.
- **Hub tabs** (`webui/src/features/learning/learning-tasks/components/TasksHubPage.tsx`): two tabs, "My Tasks" and "Task Guide".
- **My Tasks list** (`features/learning/learning-tasks/components/LearningTaskListPage.tsx`, rows in `LearningTaskRow.tsx`, details in `TaskDetails.tsx`): filter, sort, add your own task, mark done, expand, and remove. Uses the hook `hooks/useLearningTaskList.ts`.
- **Generate Tasks page** (`app/(authenticated)/learn/tasks/new/page.tsx` renders `features/learning/learning-tasks/components/GenerateTasksPage.tsx`): the goal form, the batch, and the selection to add. Candidate rows are in `CandidateRow.tsx`; the run is in `hooks/useGenerateTasks.ts`.
- **Task Guide page** (`features/learning/guides/components/pages/GuideTaskPage.tsx`, rendered as the second tab): the mentor form on the shared explainer shell. Its result is `features/learning/guides/components/results/GuideTaskResult.tsx`.
- **Learning-tasks server actions** (`features/learning/learning-tasks/actions.ts`): `loadLearningTaskList`, `saveLearningTaskList`, `loadLearningTaskDraft`, `saveLearningTaskDraft`, `generateLearningTasks`, `addGeneratedTasks`. Each returns `{ ok, data }` or `{ ok: false, error }`.
- **Guide action** (`features/learning/guides/actions/task.ts`, `guideTaskAction`): checks the signed-in user, validates the form, and returns the guide result.
- **Guide generation** (`features/learning/guides/lib/generate.ts`): asks the signed-in user's light AI model for guide tasks (tool `return_guide_tasks`).
- **Learning-tasks store** (`features/learning/learning-tasks/lib/store.ts`): reads and writes the list and the generator draft in the learner's data folder, filtered to the current subject.
- **Learning-tasks pure logic** (`lib/schema.ts`, `normalize.ts`, `validate.ts`, `text.ts`, `options.ts`): the reply schema, normalising, validation, text helpers, and the level options.
- **Guide options** (`features/learning/guides/lib/options.ts`): the current-level options used by the Task Guide.

## Server and browser split

- The browser shows the lists and forms, and calls the actions. The Task Guide keeps its form in browser storage.
- The server reads and writes the task list and the generator draft, calls the AI model, and checks the reply.
- Why it matters: the list is the learner's data and is kept by the server; the AI key stays on the server.

## Request paths

```
My Tasks (browser)
  → loadLearningTaskList (server action) → read the list, keep tasks for the current subject
  → change (add, mark done, remove, move) → saveLearningTaskList → write the list

Generate Tasks (browser)
  → generateLearningTasks (server action)
    → validateIdentity and master subject
    → check the form (subject, goal, current level, count, instructions)
    → getLlmForCurrentUser (light tier) → structured reply (mentor feedback and tasks)
    → return the batch to the browser (not saved)
  → addGeneratedTasks (server action) → append the selected tasks to the list

Task Guide (browser)
  → guideTaskAction (server action)
    → validateIdentity → check the form (GuideTaskFormSchema)
    → generate.ts (light tier, tool return_guide_tasks) → mentor feedback and tasks
    → return the result (not saved in the list)
```

## Connections to other apps

- **Study Plan**: the tasks are aimed at a goal; these apps do not read roadmaps. See [Study Plan](../study-plan/README.md).
- **Master subject** (`features/master-subject`): the list and the generator draft are kept per subject.

## AI and external calls

- **Generate Tasks (signed-in user's light AI model)**: sent: the subject, the goal, the current level, the number of tasks (1 to 10), the instructions, and a random seed. Returned: mentor feedback and a list of tasks. Each task has a title, a description (short Markdown, ending with a "Done when:" line), learning outcomes, a difficulty label ("Easy", "Medium", or "Hard" relative to the current level), and an estimated number of hours. The form says "AI writes these tasks. Your subject, goal, level and instructions are sent to an AI model to create them."
- **Task Guide (signed-in user's light AI model)**: sent: the subject, the goal, the current level, the number of tasks, what the learner has already done (one per line), and the instructions. Returned: mentor feedback and tasks. The form note says "Your entries are sent to an AI model."
- **Failure**: the error message is returned to the page; the form values are kept. "Add a subject and a goal to generate tasks." shows when the Generate Tasks form is incomplete.
- **eu-compliance-review applies**: the learner's subject, goal, level, completed work, and instructions are sent to the AI model.
