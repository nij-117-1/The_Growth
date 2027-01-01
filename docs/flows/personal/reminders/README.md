# Reminders

## Summary

Reminders nudge a person to repeat a small habit, such as drinking water or stretching, every few minutes, hours or days. A reminder only fires inside the hours and on the weekdays the person chooses. Alerts appear as a sticky toast with **Done** and **Skip** buttons on any page while the app is open in a tab, and as a system notification when the browser allows it. Each answer is logged for 14 days, and the page counts today's Done and Skipped answers.

Terms used in this folder:

- **Reminder**: one repeating nudge with a name, an interval, an active window and weekdays.
- **Interval**: how often it repeats, in minutes, hours or days.
- **Active window**: the start and end times between which alerts may fire. It may cross midnight. Equal start and end times mean all day.
- **Alert**: the toast (and system notification) shown when a reminder fires.
- **Answer**: **Done** or **Skipped**, chosen on an alert and logged.
- **Calendar file**: a `.ics` file that a person can add to a phone or computer calendar, so the reminder rings when the app is closed.

## Where it is reached

- Navigation board: Tasks area, **Reminders** (`/tasks/reminders`). The page sits inside the Tasks sidebar (the Tasks layout). It is listed under the Personal category in the catalogue.
- Page title: "Reminders | Tasks" (metadata). On-page heading: "Reminders".
- Old address: `/tools/reminders` redirects to `/tasks/reminders` (a page redirect in `webui/src/app/(authenticated)/tools/reminders/page.tsx`).
- Links into the page: the habit form on the Daily Schedule page has a link "Add one in Reminders" to `/tasks/reminders`.
- Alerts are shown on every signed-in page, because the alert component is mounted in the signed-in layout.

## Sub-apps, tabs, and modes

No tabs. Parts of the page:

- **Today** (shares the parent's data): counts of Done and Skipped today, and the next alert.
- **Reminder list** (shares the parent's data): one card per reminder, with status and actions.
- **New or edit reminder** (dialog, shares the parent's data): the form, and example starts.
- **How alerts reach you** (shares the parent's data): notification status and a test button.
- **Calendar file** (per reminder, when the repeat can be written as a calendar rule).

## Access

- Sign-in is required. Every action calls `validateIdentity()`, so the person sees and changes only their own reminders.
- The alerts are shown in the browser of the person who is signed in, in any open tab.

## Exits and outcomes

- **Done** and **Skip** on an alert write an answer to the person's answer log.
- The calendar button downloads a `reminder.ics` file.
- Links: the habit form's "Add one in Reminders" link points here; the Counters page is a separate app that can also raise alerts (countdowns).

## Open questions

- Alerts only fire while a tab is open; the page says so. Closing every tab or a sleeping device stops them. This matches the code, and the calendar file is the offered fallback.
- The code has an answer log of 14 days and up to 500 answers; older ones drop off. Whether a person can view the log beyond "Today" was not found.
- Layout at phone and desktop widths, and the behaviour of system notifications on each browser, were read from code only.

## Index

- [architecture.md](architecture.md): parts, server and browser split, the alert path, connections.
- [flow.md](flow.md): steps and page specification.
- [design.md](design.md): layout, patterns, colour roles, interaction rules.
- [data.md](data.md): the reminder record, the answer log and the browser-stored alert memory.
- [requirements.md](requirements.md): numbered requirements with status and source.

Architecture of the whole webui: [../../../webui/architecture.md](../../../webui/architecture.md). Related: [../daily-schedule/README.md](../daily-schedule/README.md), [../counter-and-countdown/README.md](../counter-and-countdown/README.md), [../tasks/README.md](../tasks/README.md), [../activity-log/README.md](../activity-log/README.md).
