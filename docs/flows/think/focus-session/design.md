# Focus session: design

The timer component carries an "Adopted design" comment (design-lab, 2026-12-30). Where it differs from `webui/AGENTS.md`, the differences are listed under "Exceptions" below.

## Layout

Desktop
- A capped width (about 5xl). The header and the back link are at the top.
- The week panel runs the full width, above the two columns.
- From the large breakpoint, the timer takes the wider left column and "Recent sessions" the right column. Both start at the top.

Phone and tablet
- One column. The order is: back link, header, note, week panel, timer, recent sessions.
- Touch targets are 44 pixels tall on phones (`h-11`, `min-h-11`), including the minute choices and the chips.
- The task field text is 16 pixels (`text-base`), so iOS does not zoom when focused.

## Patterns

- **Card** (`rounded-xl border bg-card`): the week panel, the timer, and each recent session.
- **Radio choices as labelled boxes**: "How long?" and "How did it go?" are groups of radio inputs styled as bordered boxes (the checked state uses the primary accent).
- **Chips**: "Start again: {task}" buttons above the task field, outlined buttons that start the timer with the recent task.
- **Big timer**: the countdown uses large, tabular digits (`text-5xl`, `tabular-nums`).
- **Two-tap button** (shared `ConfirmButton` for delete; inline two-tap for discard): the first tap changes the label to name the action.
- **Bar chart** (`FocusWeek.tsx`): seven bars, one per day, with the weekday names and minutes.

Where each appears
- Chips: above the task field, on the start form only.
- Two-tap: discard (timer) and delete (each recent session).
- Bar chart: the week panel at the top of the page.

## Colour roles

- **Primary action**: the filled primary button ("Start", "Finish", "Save session").
- **Secondary action**: the outline button ("I got distracted", chips, "Start again").
- **Ghost action**: "Discard this session".
- **Selected choice**: the checked radio box uses the primary border and the accent background.
- **Muted text**: the notes, the week line, the example entry, and the back link.
- **Error**: the destructive text colour in a role "alert" paragraph.
- **Dashed border**: the example entry in the empty list (signals "example only").

## Type and spacing

- Heading: 24px, bold. Section headings: semi-bold, 16px.
- Timer digits: 48px, bold, tabular.
- Notes and captions: 12 to 14px.
- Spacing: 4 units between blocks; 2 units between the recent session items.

## Interaction rules

- **Confirm or undo**: "Discard this session" and "Delete" need a second tap that names the action. Saving has no confirm (the saved session can be deleted later).
- **Stuck states**: "Save session" keeps the running session on failure, so the learner can try again.
- **Keyboard and screen readers**: the timer uses role timer with the label "Time left"; status text uses role status; errors use role alert. The minute and how-it-went choices are native radio inputs inside labels.
- **Reduced motion**: no animation in the timer was found.
- **Clock**: the client clock is read inside event handlers only, not during render.

## Exceptions to webui/AGENTS.md

- The timer has one-tap chips for recent tasks above the typed form, and a progress bar under the countdown. The page comment says these are deliberate (design-lab adoption). They follow the adopted-design exception in AGENTS.md.
- The discard control is a two-tap inline button, not the shared `DraftStatus` control. This is a reasoned choice: the running session is not a draft of a form.
- Layout at phone widths, contrast, and the radio styling were not run in a browser.
