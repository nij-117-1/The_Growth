# Learning Tasks: design

## Layout

### Desktop (1366 by 768 and wider)

- Hub: two tabs over one content area. Generate Tasks and the Task Guide stack the form and the results in one column.
- My Tasks: the "Next up" task and the add row sit above the list (from the source comment in `LearningTaskListPage.tsx`).
- Exact column widths were not verified from the source.

### Phone

- One column; the tabs sit at the top.
- Shared Learn layout rule: at tablet and landscape widths, buttons and inputs are at least 44 pixels tall and field text is 16 pixels (`webui/src/app/(authenticated)/learn/layout.tsx`).

## Patterns

- **Tabs:** My Tasks and Task Guide, each with a one-line description.
- **Task row:** title, status ("Done" or "Open"), an expand control, and row controls.
- **Next up card:** the first open task, with one Mark complete action (from the source comment).
- **Generator form:** five fields; the count is a number input from 1 to 10.
- **Candidate batch:** one row per generated task with a selection checkbox; "Select all" above the rows; "Discard these generated tasks" below.
- **Task Guide result:** a summary (the mentor feedback) then one card per task with "Learning outcomes:".
- **Empty state:** "No tasks yet" with an example.
- **Confirm text:** "Clear the form? …" before Clear all.

## Colour roles

- **Primary action:** Generate tasks, Add N tasks, Save.
- **Muted text:** hints, the disclosure line, and the draft status.
- **Status:** "Done" and "Open" are text labels, not colour alone.

## Interaction rules

- Nothing from the generator reaches My Tasks until the learner selects and adds it.
- Filter and sort do not change the saved order; moving tasks needs "Saved order".
- The generator draft is saved as the learner types; the status shows "Saving draft…" and then "Draft saved".
- A failed save reloads the list and says so.
- Clear all asks for confirmation before the form is cleared.

## Exceptions to the project UI rules (webui/AGENTS.md)

- **Next up card above the add box.** The source comment in `LearningTaskListPage.tsx` says the page is an "Adopted design (design-lab, 2026-12-30)" and that "one 'Next up' task with a single Mark complete action sits above the add box". The reason given is to show one next step first.
- **All-done state points to generating the next set, and the empty list offers an example.** The same comment describes these. The reason is the same design decision.
