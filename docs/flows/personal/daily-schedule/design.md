# Daily Schedule: design

## Layout

### Desktop

- Content capped at a wide maximum (`max-w-5xl`).
- Today: the list on the left, Quick add beside it on the right (a side rail). The "Up next" card sits above the list.
- Dashboard: summary cards in a row, the trend and weekday charts side by side, the heatmap full width, then the per-task list.
- Manage: the form opens above the lists; Active and Archived are separate sections.

### Phone

- Today: the "Up next" card, then the list, then Quick add below.
- Tabs fill the width in one row at a tall touch height.
- Dashboard charts stack.

## Patterns

- **Tab row**: three tabs (Today, Dashboard, Manage) with a save status on the right.
- **Next-up card**: a card with the task name, time and one action.
- **Task row**: a card with a tick or stepper, the name, the time, a tag, and a progress bar for counted tasks.
- **Helper disclosure**: a closed disclosure "Missed a couple of times. Make it easier?" shown only when the last two due days were missed.
- **Starter cards**: a dashed panel with five full-width example buttons.
- **Form**: fields in one column, with chips for frequency and tracking; weekday buttons in a seven-column grid; a disclosure for the optional notes.
- **Charts**: a bar chart for the trend and weekdays, and a heatmap for the year. Each has a text summary for screen readers.
- **Confirm dialog**: for delete, naming the task.

## Colour roles

- **Primary action**: the selected tab, "Add task" and "Save changes", and the filled tick.
- **Habit colours**: six named colours (orange, blue, green, violet, rose, amber) for each task. These are fixed palette colours, not theme tokens (see the exception below).
- **Done and not done**: the charts use a green fill for done days and a grey fill for other days.
- **Muted text**: descriptions, hints and the "Not logged" text.
- **Danger**: save errors and the delete action.

## Type and spacing

- Page title large and bold. Section headings semibold.
- Tabular figures for counts and times.
- Buttons and rows are at least 44px tall on phones (`h-11`). From the medium breakpoint they drop to 32px or 36px (`md:h-8`, `md:h-9`).

## Interaction rules

- **Destructive actions**: delete asks first and names the task. Archive is the safe choice and offers Undo.
- **Keeping input**: the form keeps the typed values if a save fails; the list keeps the change on screen with a retry.
- **Progressive disclosure**: the "Missed a couple of times" helper, the optional notes in the form, and the per-task list are closed until opened.
- **Keyboard and screen readers**: every tick and stepper button has a label that says the task name and the state. The save status is polite. Charts have text summaries.
- **Reduced motion**: no motion is used by the list.
- **Exceptions to `webui/AGENTS.md`**: the Today tab is marked "Adopted design (design-lab, 2026-12-30)". The code gives these reasons: Today leads with a "Next up" card (one tap to finish the next task); Quick add (name and optional time) sits beside the list so a task is added without leaving Today; saving shows a visible status; desktop uses a side rail. The Dashboard and Manage tabs are unchanged. The colour classes for task colours (in `lib/habits.ts`) and the chart fill colour (in `HabitDetail.tsx`) are fixed palette colours, not theme tokens. They are kept because they are data colours chosen by the person, and the chart fill is a fixed green; this is recorded as an exception, not changed.
