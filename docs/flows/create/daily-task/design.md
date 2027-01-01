# Task of the Day: design

The files `webui/src/app/(authenticated)/create/daily-task/page.tsx` and `webui/src/features/practice/daily-task/components/DailyTaskPage.tsx` are marked as an adopted design (design-lab, 2026-12-30). The differences from the project UI rules are listed at the end.

## Layout

**Desktop (from `lg`, about 64 rem)**

- Two columns: the main column (today's task or finished card, the choices, the form) and a 22 rem side column (the seven-day strip, then the last five tasks). The side column sits beside the main one and is not sticky.
- The header sits across the top.
- The page has a capped width of 72 rem (`max-w-6xl`).

**Phone and tablet (below `lg`)**

- One column. The main column comes first, then the seven-day strip and the history below it.
- The page edge padding is removed on phones so the cards go close to the screen edge (cards keep their own inner padding).

**Tablet and landscape phone**

- The shared Create layout raises text boxes, selects, and buttons to 44 px tall in this width range, and text to 16 px. See `webui/src/app/(authenticated)/create/layout.tsx`.

## Patterns

- **Card:** every block is a rounded card with a border and inner padding: today's task, the finished card, the choices, the form, the week strip, and the history.
- **Choice card:** each choice is a card with the kind line, title, reason, a disclosure for the steps, and a full-width button on phones.
- **Form:** the pain question (three radio choices shown as chips), the settings disclosure, and the submit button.
- **Chips:** pain and minutes and feel are radio choices shown as bordered boxes that fill when selected.
- **Disclosure:** "Your settings" (with its summary line), "Show the steps" on each choice, and the history entries.
- **List:** the last five tasks, as a divided list.
- **Week strip:** seven tiles in a row, one per day, with a status icon (check, dash, or circle) and the day number.
- **Empty state:** a centred box with an icon and short text (used for "No master subject yet" and "No tasks yet").
- **Dialog:** none.
- **Tab:** none.

## Colour roles

- **Primary:** "Choose this", "Show me today's choices", "Done" (filled); the selected radio chip (filled primary with primary text).
- **Secondary:** "Repeat" (outlined); "Skip today", "Easier", "Harder" (ghost).
- **Primary border:** today's task card.
- **Error:** the alert line and the sharp-pain note (destructive border, tinted background).
- **Muted text:** reasons, minutes, the footnotes, the status lines.
- **Week tiles:** done tiles use a primary tint; skipped tiles a muted background; to-do tiles a dashed primary border; no-task tiles plain.
- **Safety card:** shown in the shared risk card style (not read in detail for colour).

## Type and spacing

- Page title: the shared page header style.
- Card titles: semibold, large-ish for today's task (`text-lg`).
- Body and steps: the small body size; the steps are a numbered list.
- Spacing: 4 units between blocks; 3 units between the choices; 2 units inside cards.
- The minutes and the day numbers use tabular figures in the week strip.

## Interaction rules

- **No confirmation** for "Done", "Skip today", "Choose this", or the new choices. Each is a single tap on a visible button. "Done" and "Skip today" cannot be reversed from the page.
- **Secondary actions:** "Skip today" is a ghost button, so it is less prominent than "Done".
- **Pain first:** the pain answer is asked before any choice is shown, and a sharp answer hides the choices.
- **Keep input:** the settings and the note stay when an action fails; the page reloads the fresh data after a failed action, so the screen matches the server.
- **Keyboard:** the chips are real radio buttons (visually hidden) with focus rings; the disclosures are native details elements.
- **Screen readers:** the busy line has the status role; the errors have the alert role; the week strip is an ordered list labelled "Last 7 days, oldest first" and marks today with the current-date state.
- **Reduced motion:** no decorative motion.
- **AI labels:** "(written by AI)" in the choices heading; the form note says what goes to the model.

## Exceptions to the project UI rules (`webui/AGENTS.md`)

The file's comment names these differences, on purpose:

- **Settings fold into one row** so the choices and the task come first.
- **The pain question stays visible** (it is not folded away), because it decides what is allowed.
- **A seven-day strip and a done or skipped card** show progress and the next step.
- **The loading message names the step** and the input stays on screen.
- **One page header, no second heading.**

Other points:

- The page has two filled buttons at once in some states (the submit button and a choice button are both filled primary). The rules ask for one primary action per view; the file does not explain this.
