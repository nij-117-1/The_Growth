# Reminders: design

## Layout

**Desktop (1366 by 768 and wider)**
- Content capped at `max-w-5xl`.
- Header with the title and the **Add reminder** button at the right.
- Today summary and notification status below the header.
- The reminder cards in two columns from the medium breakpoint up.
- The form opens in a dialog of up to 90% of the screen height, with its own scroll, `sm:max-w-lg` wide.

**Phone**
- One column of cards. The header stacks: title, then a full-width **Add reminder** button.
- Card buttons (edit, calendar, delete, switch) are 44px on phones and 32px from the medium breakpoint.
- The dialog is full width with 44px controls.
- Example starts stack as full-width rows.

## Patterns

- **Reminder card**: a card with the name, a description line, the next time, a switch, and icon buttons.
- **Today summary**: three numbers side by side with small labels.
- **Interval form**: number field beside a segmented unit control (Minutes, Hours, Days).
- **Window fields**: two time fields, one "At" or "From" and one "Until".
- **Day picker**: seven toggle buttons with short weekday names.
- **Preview line**: a small line showing the reminder as it will read.
- **Toast alert**: a sticky message with two large buttons (**Done**, **Skip**).
- **Notification status**: a panel with an icon, a headline, a paragraph and up to two buttons.
- **Example buttons**: outline buttons that fill the form.
- **Confirm dialog**: for delete.

## Colour roles

- Primary action: **Add reminder** and **Save changes** (filled); **Done** on the alert.
- Secondary: **Send a test**, **Allow notifications**, the calendar file and edit buttons (ghost and outline).
- Destructive: **Delete** in the confirm dialog, and the delete icon colour.
- Status: "Paused" in muted text; the next-time line in foreground text when enabled.
- Error: destructive text for the form error.
- Notification headlines use the foreground colour; the icon changes with the permission state.

Colours are theme tokens.

## Type and spacing

- The page heading is the largest text on the page.
- Card names are semi-bold; descriptions are small and muted.
- The Today numbers are large and tabular.
- Spacing 16px on phones and 24px on desktop between sections.

## Interaction rules

- Delete needs a dialog that names the reminder ("It will stop reminding you.").
- Pausing with the switch and editing do not need a confirm; both are reversible.
- Alerts stay on screen until closed, so a reminder is not missed; **Done** and **Skip** record the answer.
- The form moves focus to the field that has the problem.
- The dialog is the shared dialog component; focus moves to a named field after a validation error (`RemindersPage.tsx`).
- Keyboard: the unit choices form a group labelled "Unit"; the remaining controls are native inputs and buttons.
- Screen readers: errors use `role="alert"`; the notification status uses `role="status"`; icon buttons have `aria-label`s.
- Reduced motion: not checked in the files read for this page.

## Differences from the project UI rules (`webui/AGENTS.md`)

- The page comment says it was designed in design-lab (2026-12-30) and lists its differences on purpose: a Today count at the top, and the dialog for the form.
- Alerts are shown as toasts that stay until closed, and they are not modal. This is a deliberate choice written in the code so a reminder does not vanish unseen.
- The two-tap pattern is not used for delete here; a confirm dialog that names the reminder is used instead, as the project rules allow.
