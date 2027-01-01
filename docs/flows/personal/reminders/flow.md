# Reminders: flow

## Steps

1. The person opens `/tasks/reminders` (or follows the old `/tools/reminders` address, which redirects here).
2. The page shows the header, the Today summary, the notification status, and either the examples (no reminders) or the list.
3. The person presses **Add reminder** (or an example). The dialog **New reminder** opens with the form.
4. The person fills in the name, the interval and unit, the active window, and the days, and sees a preview. Then **Add reminder**.
   - Branch: name empty → "Give the reminder a name." (focus moves to the name field).
   - Branch: interval out of range → "Repeat every {min} to {max} {unit}." (focus moves to the interval field).
   - Branch: times missing → "Choose both active times."
   - Branch: no days → "Pick at least one day."
   - Branch: list full (20) → "Limit of 20 reached" on the button, and the add is refused.
5. The reminder appears in the list with its description and next time ("Next: …") or "Paused".
6. While the app is open in a tab, a reminder fires at its times: a sticky toast with the name, "Due at HH:MM", and **Done** and **Skip** buttons. A system notification is also sent when allowed.
7. The person presses **Done** or **Skip**. A short toast confirms it, and the Today counts update.
8. The person may switch a reminder off or on, edit it (**Edit reminder {name}**), download its calendar file, or delete it (confirm dialog with **Cancel** or **Delete**).
9. The person may allow system notifications (**Allow notifications**) or send a test (**Send a test**).

## Page 1: Reminders (`/tasks/reminders`)

**Identity**
- Route: `/tasks/reminders`. Source: `webui/src/app/(authenticated)/tasks/reminders/page.tsx`; screen `features/tools/reminders/components/RemindersPage.tsx`.
- Route group removed from the URL. Server page with a client screen, inside the Tasks layout.

**Purpose**
- Set up small repeating nudges for habits, and answer them when they fire.

**Layout regions**
1. Header: title, description, and the **Add reminder** button.
2. Today summary and notification status.
3. Example starts (when there are no reminders) or the list of reminder cards.
4. Dialog for new and edit.

**On-screen text**

Header:
- Title "Reminders". Description "Nudges for small habits, only in the hours and on the days you choose. For a one-off nudge about one task, use “Remind me at” on that task."
- Button "Add reminder"; when full, "Limit of 20 reached" (disabled).

Examples (buttons, each fills the form):
- "Drink water, every 2 hours"
- "Stretch, every 45 minutes on workdays"
- "Review the day, daily at 20:00"
- "Start winding down, daily at 21:30"
- "Brush teeth, daily at 07:30"
- "Brush teeth before bed, at 21:45"

Empty state: "No reminders yet. Start from an example, or make your own."

Today summary (`TodaySummary.tsx`):
- Heading "Today". Note "Done and skipped come from the buttons on each alert."
- Counts labelled "Done", "Skipped", and "Next alert" (value is the time, or "None"; the reminder name appears under it).

Notification status (`AlertStatus.tsx`):
- Headlines: "System notifications are on" · "System notifications are not on yet" · "System notifications are blocked. Allow them for this site in your browser settings." · "This browser cannot show system notifications, so alerts appear on this page only."
- Text: "Reminders fire on any page while this app is open in a tab. A background tab is fine, though it can run a minute late. Closing every tab of the app, or a sleeping device, stops them. For bedtime or teeth, use the calendar button on a reminder to add it to your phone or computer calendar."
- Buttons: "Allow notifications" (only when not yet decided), "Send a test". Test toast title "Test reminder".

Dialog (`RemindersPage.tsx`):
- Titles "New reminder" and "Edit reminder". Description "It alerts you on any page while the app is open in a tab."

Form (`ReminderForm.tsx`):
- "What to remember" (name; up to 80 characters).
- "Repeat every" (number) with unit buttons in a group labelled "Unit": "Minutes", "Hours", "Days".
- "At" (for daily reminders) or "From" (other units), and "Until" (window end). The window may cross midnight; the same start and end means all day.
- Legend "Days" with "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun".
- "Preview: " line (the description as it will read).
- Buttons: "Add reminder", "Save changes", "Saving…".

Validation messages: "Give the reminder a name." · "Repeat every {min} to {max} {unit}." (minutes 5 to 1440; hours 1 to 168; days 1 to 365) · "Choose both active times." · "Pick at least one day." · "Invalid reminder."

Card (`ReminderCard.tsx`):
- Name as a heading; description such as "Every 2 hours · 08:00–20:00 · Every day" (from `labels.ts`).
- Status: "Paused" when off; otherwise the next time, with "today", "tomorrow", a short weekday, or a date; "No upcoming times. Check the days and hours." when none.
- Switch (on or off) for the reminder.
- Calendar file button: `aria-label` "Download a calendar file for {name}"; title "Add to your calendar, so it rings when this app is closed". Shown only when the repeat can be written as a calendar rule.
- Edit button: `aria-label` "Edit reminder {name}".
- Delete button: `aria-label` "Delete reminder {name}". Dialog text "It will stop reminding you." with **Cancel** and **Delete**.

Alert toast (`useReminderScheduler.ts`):
- Title is the reminder name; description "Due at HH:MM", with " · N earlier missed" when some were missed.
- Buttons **Done** and **Skip**. The toast stays until closed.
- System notification: the same name and description, when allowed.
- After a click: "{name}: marked done" or "{name}: skipped". On failure: "{name}: your answer was not saved. Open Reminders to see what was recorded."
- Countdown finish: "Time is up: {name}".

Messages from actions: "Reminder added" and "Reminder updated" (toasts). "You have reached the limit of 20 reminders. Delete one to add another." "Could not add the reminder. Try again." "Could not save reminders. Your last change was undone." "That reminder no longer exists. Refresh the page." "That reminder time is too old or not yet due." "Could not save your answer. Try again."

**States**
- Empty: the empty text and the six examples.
- Loading: the page is server-rendered with the list; the Today values show a dash until the browser has loaded the times.
- Error: a toast, or an alert under the form (the form keeps what was typed).
- Success: the list updates; toasts confirm.

**Actions**
- **Add reminder** → adds (reversible by deleting).
- **Switch** → pauses or resumes (reversible).
- **Edit** → saves changes to the reminder (reversible by editing again).
- **Delete** → confirm dialog; cannot be undone.
- **Done / Skip** on an alert → logs the answer (it is kept for 14 days).
- **Allow notifications** → asks the browser for permission.
- **Send a test** → shows a test toast and, if allowed, a test system notification.
- **Calendar file** → downloads a file; nothing is changed in the app.

**Data on this page**: see [data.md](data.md).

## Branches summary

- Limit reached → the add is refused.
- Permission denied → alerts appear on the page only.
- Reminder deleted in another tab → "That reminder no longer exists. Refresh the page."
- Several alerts missed → one alert with "· N earlier missed".
- Tab closed → no alerts; the calendar file is the fallback.
