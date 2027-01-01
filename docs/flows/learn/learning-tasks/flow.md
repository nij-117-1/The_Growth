# Learning Tasks: flow

## Page order

1. The learner opens `/learn/tasks`. The **My Tasks** tab opens first. With no tasks, "No tasks yet" is shown.
2. In My Tasks the learner adds their own task ("Add your own task"), marks tasks done, expands or removes them.
3. The learner goes to **Generate Tasks** at `/learn/tasks/new`, fills the form, and taps **Generate tasks**.
   - Branch: subject or goal missing: "Add a subject and a goal to generate tasks."
   - The box shows "Generating tasks…".
4. The batch appears. The learner selects the tasks to keep and taps **Add N tasks** (N is the number selected; the button reads "Adding…" while it runs). A success message "Added to your list" follows.
   - Branch: the learner taps "Discard these generated tasks" instead.
5. The kept tasks appear in **My Tasks**.
6. Alternative: the learner opens the **Task Guide** tab, fills its form, and taps **Generate Tasks** (its label). The box shows "Crafting your tasks…". The result shows mentor feedback and tasks; nothing is added to My Tasks in the code read.

## Page: Learning Tasks (`/learn/tasks`)

### Identity

- Route: `/learn/tasks`
- Source: `webui/src/app/(authenticated)/learn/tasks/page.tsx` renders `features/learning/learning-tasks/components/TasksHubPage.tsx`, with the tabs **My Tasks** (`LearningTaskListPage.tsx`) and **Task Guide** (`features/learning/guides/components/pages/GuideTaskPage.tsx`).
- Route group `(authenticated)` is removed from the URL.

### Purpose

Keep the learner's practical study tasks, track which are done, and ask for new tasks toward a goal.

### Layout regions

1. Page title "Learning Tasks" and the tab bar.
2. My Tasks: header with progress, filter and sort, the "Next up" task, the add-your-own row, the list.
3. Task Guide: the title, the description, the form, and the result.

### On-screen text: My Tasks

- Tab description: "Learn by doing: the practical tasks that move you toward your goal."
- Empty: "No tasks yet"; prompt "Ready for the next set? Generate tasks toward your goal."
- No subject: heading "No master subject yet"; link "Choose one on the Learn page"; text "Choose a master subject on the Learn page first. Your tasks are saved under it, so each subject keeps its own list."
- Loading (screen-reader text): "Loading your tasks…"
- Controls: "Filter tasks" and "Sort tasks" (aria labels). Sort options: "Saved order", "Newest first", "Open first". Progress: "Task progress" (aria label).
- Next task: label "Next up" on the first open task.
- Reorder note: "Moving tasks works with All tasks shown in Saved order."
- Add row: aria label and placeholder "Add your own task".
- Row controls: "Expand {task title}" and "Collapse {task title}" (aria labels).
- Expanded details: heading "Learning outcomes".
- Save status: "Saving…"; failure: "Your last change wasn't saved. The list was reloaded."

### On-screen text: Generate Tasks (`/learn/tasks/new`)

- Page title "Generate Tasks".
- Description: "Turn your goal into concrete tasks. Review the suggestions and keep only the ones you want on your list."
- Fields: "Subject" (placeholder "e.g. FastAPI"); "Your goal" (placeholder "e.g. Build production-grade Python APIs"); "Current level" (options "Beginner", "Intermediate", "Advanced", "Professional", "Expert"); "Number of tasks" (1 to 10); "Instructions (optional)" (placeholder "e.g. Clean folder structure").
- Submit: "Generate tasks". Pending: "Generating tasks…".
- Hint when incomplete: "Add a subject and a goal to generate tasks."
- Disclosure: "AI writes these tasks. Your subject, goal, level and instructions are sent to an AI model to create them."
- Review: "Check each one before you keep it. Only the kept tasks reach your list."; "AI-generated"; "Select all"; "Select tasks to add"; "Discard these generated tasks"; the add button "Add N task" or "Add N tasks" (N is the selection count); "Adding…" while it runs; the success message "Added to your list" (shown as a toast).
- Clear all: "Clear all", with the confirm text "Clear the form? Your subject, goal and instructions will be removed."
- Reset: aria label "Reset form".
- Draft status: "Loading your saved draft…", "Saving draft…", "Draft saved".
- Choose a subject: link "Choose one on the Learn page" when no subject is set.

### On-screen text: Task Guide (tab)

- Title "Task Guide"; description "Tell a mentor what you have already done and what you are aiming for. Get feedback and the next tasks that stretch you, then add them to My Tasks."
- Fields: "Subject" (placeholder "e.g. FastAPI"); "Your Goal" (placeholder "e.g. Build production-grade Python APIs"); "Current Level" (select); "Number of Tasks" (1 to 10); "What you have already done (optional)" (placeholder "One completed task per line…", hint "The mentor builds on what you have already done."); "Instructions (optional)" (placeholder "e.g. Clean folder structure").
- Submit "Generate Tasks"; pending and busy "Crafting your tasks…"; note "Your entries are sent to an AI model."
- Empty state: "No tasks yet" with the description 'Try subject "FastAPI" with the goal "Build production-grade Python APIs".'
- Result: the mentor feedback as the summary; task cards with "Learning outcomes:"; when none come back, "No tasks were generated."

### States

- **Empty:** "No tasks yet" on My Tasks; the example on the Task Guide.
- **Loading:** "Loading your tasks…" (My Tasks), "Generating tasks…" (Generate Tasks), "Crafting your tasks…" (Task Guide). The form stays visible.
- **Error:** the server message; the form values are kept.
- **Success:** the list, the batch for review, or the Task Guide result.

### Actions

- **Add your own task:** adds a task to the list and saves it.
- **Mark done / open:** changes the task's status and saves it.
- **Expand / Collapse:** shows or hides the task details.
- **Remove:** removes the task.
- **Filter / Sort:** changes the view. Moving tasks needs "Saved order".
- **Generate tasks (Generate Tasks):** runs the AI step. Nothing is saved.
- **Add N tasks:** adds the selected generated tasks to My Tasks.
- **Discard these generated tasks:** clears the batch.
- **Clear all / Reset form:** clears the form after the confirm text.
- **Generate Tasks (Task Guide):** runs the mentor step. Nothing is saved to My Tasks in the code read.

### Data on this page

See [data.md](data.md).
