# Reminders: requirements

Status key: Built (in code and reachable), Partial, Not built, Unknown.

## Functional

**REMINDERS-FR-01: Add a reminder with name, interval, window and days.** Status: Built.
- Acceptance: a valid form adds a reminder shown in the list with "Reminder added"; each invalid field shows its message (for example "Pick at least one day.").
- Source: `features/tools/reminders/components/ReminderForm.tsx`; `lib/validate.ts`; `actions.ts` (`addReminderAction`).

**REMINDERS-FR-02: Interval limits by unit.** Status: Built.
- Acceptance: minutes 5 to 1,440, hours 1 to 168, days 1 to 365; outside these the message "Repeat every {min} to {max} {unit}." is shown.
- Source: `lib/validate.ts` (`UNIT_LIMITS`).

**REMINDERS-FR-03: Fire only inside the window and on chosen days.** Status: Built.
- Acceptance: with a window of 08:00 to 20:00 and Monday to Friday, no alert fires on Saturday or at 21:00. A window that crosses midnight (for example 22:00 to 06:00) fires across the night. Equal times fire all day.
- Source: `lib/schedule.ts` (`occurrencesBetween`, `inWindow`).

**REMINDERS-FR-04: One alert per reminder after missed times.** Status: Built.
- Acceptance: with several missed fire times, one toast shows the latest time and "· N earlier missed".
- Source: `hooks/useReminderScheduler.ts`.

**REMINDERS-FR-05: Alert toast with Done and Skip that stays until closed.** Status: Built.
- Acceptance: the toast has "Done" and "Skip" and does not close on its own (duration infinite, close button present).
- Source: `hooks/useReminderScheduler.ts`.

**REMINDERS-FR-06: Each alert is shown once across tabs.** Status: Built.
- Acceptance: with two tabs open, one toast appears per fire time.
- Source: `lib/alerts.ts` (`claimAlert`, lock and local storage).

**REMINDERS-FR-07: System notification when allowed.** Status: Built.
- Acceptance: after "Allow notifications" is granted, a due reminder also sends a system notification; when blocked or unsupported, the status text says so.
- Source: `lib/browser-notify.ts`; `components/AlertStatus.tsx`.

**REMINDERS-FR-08: Answers are logged and counted today.** Status: Built.
- Acceptance: pressing Done or Skip adds one answer; "Today" shows "Done" and "Skipped" counts for the day.
- Source: `actions.ts` (`answerReminderAction`); `lib/log.ts`; `TodaySummary.tsx`.

**REMINDERS-FR-09: Answers cannot be logged for an old or future time.** Status: Built.
- Acceptance: an answer for a time more than 14 days old, or more than a minute in the future, is refused with "That reminder time is too old or not yet due.".
- Source: `actions.ts` (`answerReminderAction`).

**REMINDERS-FR-10: Pause and resume.** Status: Built.
- Acceptance: the switch pauses a reminder (status "Paused", no alerts) and resumes it.
- Source: `ReminderCard.tsx`; `actions.ts` (`toggleReminderAction`); `lib/schedule.ts` (`occurrencesBetween` returns nothing when disabled).

**REMINDERS-FR-11: Edit a reminder.** Status: Built.
- Acceptance: "Edit reminder {name}" opens the dialog "Edit reminder"; "Save changes" updates the reminder and keeps its id and creation time.
- Source: `RemindersPage.tsx`; `actions.ts` (`updateReminderAction`).

**REMINDERS-FR-12: Delete needs a named confirm.** Status: Built.
- Acceptance: "Delete reminder {name}" opens a dialog "It will stop reminding you." with "Cancel" and "Delete".
- Source: `ReminderCard.tsx`.

**REMINDERS-FR-13: Limit of 20 reminders.** Status: Built.
- Acceptance: at 20, the button reads "Limit of 20 reached" and an add is refused with the limit message.
- Source: `lib/validate.ts` (`MAX_REMINDERS`); `actions.ts`; `RemindersPage.tsx`.

**REMINDERS-FR-14: Calendar file for repeats a calendar can express.** Status: Built (partly).
- Acceptance: "Download a calendar file for {name}" appears only when `calendarEvents` returns events; the file is named `reminder.ics`.
- Source: `lib/calendar.ts`; `ReminderCard.tsx`.
- Note: the calendar file is a fallback for when the app is closed; the page says so.

**REMINDERS-FR-15: Examples fill the form.** Status: Built.
- Acceptance: the six examples in the empty state and dialog prefill name, interval, unit, and where set, weekdays and start time.
- Source: `RemindersPage.tsx` (`EXAMPLES`).

**REMINDERS-FR-16: Old address redirects.** Status: Built.
- Acceptance: `/tools/reminders` leads to `/tasks/reminders`.
- Source: `app/(authenticated)/tools/reminders/page.tsx`.

**REMINDERS-FR-17: Alerts on any signed-in page.** Status: Built.
- Acceptance: the alert host is mounted in the signed-in layout, so an alert shows on the dashboard as well as this page.
- Source: `app/(authenticated)/layout.tsx` (`GlobalAlerts`).

**REMINDERS-FR-18: Reminders do not write to the Activity log.** Status: Built.
- Acceptance: answering an alert adds no Activity log entry.
- Source: `actions.ts` (no `recordActivity` call).

## Non-functional

- **Privacy**: reminders and answers are private to the signed-in account. Nothing is sent to a model or outside service; system notifications show the reminder name and time on the device. Source: `actions.ts`; `lib/browser-notify.ts`.
- **Timing**: the scheduler checks about once per second; a hidden tab waits a short extra delay (4 seconds). Source: `hooks/useReminderScheduler.ts` (`TICK_MS`, `HIDDEN_DELAY_MS`).
- **Retention**: answers kept 14 days and at most 500. Source: `lib/log.ts` (`LOG_KEEP_DAYS`, `LOG_MAX`).
- **Touch**: buttons are 44px on phones. Source: `ReminderCard.tsx`; `ReminderForm.tsx`.
- **Accessibility**: errors are `role="alert"`; the status region is `role="status"`; icon buttons have `aria-label`. Source: `ReminderForm.tsx`; `AlertStatus.tsx`; `ReminderCard.tsx`.
- **Honest limits**: alerts need an open tab; the page says so. Source: `AlertStatus.tsx`.

## Open questions

- The answer log is stored but no screen shows past answers beyond today's counts. Confirm whether a history view is wanted.
- Behaviour of system notifications differs by browser and was not run in a browser.
- The calendar file shows only some repeat patterns; the rule that decides this is in `lib/calendar.ts` and was not tested against every combination.
