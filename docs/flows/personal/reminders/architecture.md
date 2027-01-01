# Reminders: architecture

Whole-app context: [../../../webui/architecture.md](../../../webui/architecture.md).

## Parts

- **Route page** `webui/src/app/(authenticated)/tasks/reminders/page.tsx` (server component): checks identity, reads the reminder list and the answer log, normalises both, and renders the client page. Lives inside the Tasks layout (`app/(authenticated)/tasks/layout.tsx`), which adds the Tasks sidebar.
- **Redirect page** `app/(authenticated)/tools/reminders/page.tsx`: redirects to `/tasks/reminders`.
- **Page** `features/tools/reminders/components/RemindersPage.tsx` (client): the header, the Today summary, the list, the dialog, the examples and the notification status.
- **Form** `components/ReminderForm.tsx` (client): name, interval, unit, window, weekdays, preview, submit.
- **Card** `components/ReminderCard.tsx` (client): description, next time, enable switch, calendar file, edit, delete.
- **Today summary** `components/TodaySummary.tsx` (client): Done, Skipped and Next alert.
- **Notification status** `components/AlertStatus.tsx` (client): permission headline, explanation, "Allow notifications", "Send a test".
- **Alert host** `components/GlobalAlerts.tsx` (client): mounted once in `app/(authenticated)/layout.tsx`; runs the scheduler on every signed-in page.
- **Scheduler** `hooks/useReminderScheduler.ts` (client): once per second, works out which reminders and countdowns are due, shows the toasts, sends system notifications, and logs answers.
- **Store hooks** `hooks/useReminderStore.ts`, `hooks/useReminderDraft.ts`, `hooks/useReminderLog.ts`.
- **Schedule rules** `lib/schedule.ts` (pure): clock parsing, interval to minutes, fire times between two moments, the next fire time.
- **Validation and storage shape** `lib/validate.ts` (pure): form checks, limits, and safe reading of stored reminders.
- **Answer log rules** `lib/log.ts` (pure): answer shape, 14-day keep rule, counts for today.
- **Alert memory** `lib/alerts.ts`: remembers which alerts have fired (browser storage and a lock, so a toast is shown once across tabs); announces changes between components.
- **Labels** `lib/labels.ts` (pure): the text for intervals, days, the description and the next time.
- **Calendar file** `lib/calendar.ts` (pure) and the download in `lib/calendar.ts` (`downloadCalendar`).
- **Browser notifications** `lib/browser-notify.ts`: asks permission and shows a system notification.
- **Types** `types.ts`.
- **Server actions** `actions.ts` (`"use server"`): add, save the whole list, toggle, remove, update, answer, read the log, read the alert sources.
- **Shared**: `features/user-data/lib/user-data-store.ts` (`readUserData`, `updateUserData`, `writeUserData`); `features/tools/counters/lib/counters.ts` (countdowns for the alert host).

## Server and browser split

- The server stores the list and the answer log, and checks every change (limits, ranges, the name, the window times).
- The browser decides when to alert. It reads the saved list through `getAlertSourcesAction`: once about 1.5 seconds after the app opens, again when a hidden tab is shown after it has been stale, and again whenever a reminder or countdown changes (`announceAlertsChanged`). Between reads it works out fire times each second on the device's own clock.
- Alerts are not sent by the server. Nothing runs on the server on a timer. A closed tab cannot alert, which is why the calendar file exists.
- An answer is sent back to the server, which checks that the reminder still exists and that the fire time is recent, not in the future, and not older than 14 days.

## Request path

Add a reminder:

```text
"Add reminder" (form) → addReminderAction(input)
  → validateIdentity() → parseReminderInput → validateReminderInput (name, interval range, times, weekdays)
  → server sets id and createdAt, enabled = true
  → updateUserData("tools-reminders", under lock; limit 20)
  → returns the full list → page replaces it and shows "Reminder added"
```

Alert (in any open tab):

```text
GlobalAlerts → useAlerts → getAlertSourcesAction() (enabled reminders + running countdowns)
  → once per second: occurrencesBetween(reminder, since, now) → last due time
  → claimAlert("r:<id>", time) → only one tab shows it
  → toast "<name>" with "Due at HH:MM" (and "· N earlier missed") and buttons Done / Skip
  → showBrowserNotification(...) when permitted
  → Done or Skip → answerReminderAction({ reminderId, dueAt, answer })
     → checks the reminder exists and the time is recent → recordAnswer → log saved
     → toast "<name>: marked done" or "<name>: skipped"
```

Toggle, edit, delete: `toggleReminderAction`, `updateReminderAction`, `removeReminderAction` each change one reminder under the file lock and return the list.

## Connections to other apps

- **Daily Schedule**: its habit form links to this page for a reminder. See [../daily-schedule/README.md](../daily-schedule/README.md).
- **Counters**: the alert host also raises "Time is up" for finished countdowns, read from the counters store (`features/tools/counters/`). See [../counter-and-countdown/README.md](../counter-and-countdown/README.md).
- **Tasks**: the Tasks area's sidebar holds this page; task-level "Remind me at" is a separate feature (`features/tools/tasks/`). See [../tasks/README.md](../tasks/README.md).
- **Activity log**: reminders do not write to the activity log. Answers are kept only in this app's answer log.

## AI and external calls

- None. The reminder app calls no model and no outside service.
- The calendar file is created in the browser and downloaded; nothing is uploaded.
- Browser notifications use the browser's own notification service; the text shown is the reminder name and the due time.

## Failure handling

- Add at the limit: "You have reached the limit of 20 reminders. Delete one to add another."
- Change or save failure: "Could not save reminders. Your last change was undone." (the list is written only when the change is valid).
- Reminder gone (for example another tab deleted it): "That reminder no longer exists. Refresh the page."
- Answer save failure: the toast "<name>: your answer was not saved. Open Reminders to see what was recorded."
- Offline: the alert sources are not reloaded; the tab tries again when it is next shown.
