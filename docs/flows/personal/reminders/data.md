# Reminders: data

## Stored records

**1. Reminder list**
- Name: reminders.
- Storage: user-data namespace `tools-reminders` (file `tools-reminders.json` in the user's folder under the app data folder).
- Owner key: the signed-in username from `validateIdentity()`.
- Write frequency: each add, edit, switch, delete, and save of the list.
- Limit: 20 reminders.

Fields of one reminder:

- **id** (text, 1 to 64 characters): generated on the server (random UUID).
- **name** (text, up to 80 characters, trimmed, required): what to remember.
- **every** (whole number): the interval. Limits by unit: minutes 5 to 1,440; hours 1 to 168; days 1 to 365.
- **unit** (one of `minutes`, `hours`, `days`): the interval unit.
- **windowStart** and **windowEnd** (text, `HH:mm`): the active window. It may cross midnight. Equal times mean all day.
- **weekdays** (list of whole numbers 0 to 6; 0 is Sunday, 6 is Saturday): the days it may fire on. At least one day is needed when added.
- **enabled** (true or false, default true): paused when false.
- **createdAt** (text, ISO time): set on the server; the first fire time is worked out from it.

Who sets each field: the person (name, interval, unit, window, weekdays, enabled); the server (id, createdAt, enabled on add).

**2. Answer log**
- Name: reminder answers.
- Storage: user-data namespace `tools-reminders-log` (file `tools-reminders-log.json`).
- Owner key: the signed-in username.
- Write frequency: each Done or Skip.
- Limits: answers older than 14 days are dropped; at most 500 kept.
- Fields of one answer:
  - **reminderId** (text): the reminder the answer is for.
  - **name** (text, up to 80 characters): copied from the stored reminder on the server, not from the browser.
  - **dueAt** (text, ISO time): the fire time being answered. It must not be in the future by more than a minute, and not older than 14 days.
  - **answer** (one of `done`, `skipped`).
  - **answeredAt** (text, ISO time): set on the server.

**3. Alert memory (browser only)**
- Name: the list of alerts already shown.
- Storage: browser local storage, key `tools-alerts-fired-v1`; access is guarded by a browser lock so that only one tab shows each alert.
- Fields: a map from an alert key (for example `r:<reminder id>`, or a countdown key) to the last time it was shown.
- Purpose: a reminder that fired is not shown twice in different tabs.

## Example

Example (made-up values):

```text
reminder
  id:          "5e2f8a9c-1d7b-4e3a-b6c0-9f8e7d6c5b4a"
  name:        "Drink water"
  every:       2
  unit:        "hours"
  windowStart: "08:00"
  windowEnd:   "20:00"
  weekdays:    [1, 2, 3, 4, 5]
  enabled:     true
  createdAt:   "2026-12-15T07:30:00.000Z"

answer
  reminderId: "5e2f8a9c-1d7b-4e3a-b6c0-9f8e7d6c5b4a"
  name:       "Drink water"
  dueAt:      "2026-12-30T10:00:00.000Z"
  answer:     "done"
  answeredAt: "2026-12-30T10:01:12.000Z"
```

## Lifecycle

- **Created**: a reminder on add (enabled); an answer on each Done or Skip.
- **Changed**: a reminder on edit or switch; the list is saved whole by the save action (used for switches and deletes).
- **Deleted**: a reminder on delete (its past answers stay in the log until they are 14 days old). Deleting a reminder does not remove its answers early.
- **Exported**: a calendar file per reminder, when the repeat can be written as a calendar rule. The file holds the times, not the answers.
- **Old records**: answers are dropped after 14 days or beyond 500 entries. Reminder list entries are not pruned.

## Links to other apps' data

- Read by the alert host together with the countdowns in the [Counter and countdown](../counter-and-countdown/data.md) store.
- The habit form in the [Daily schedule](../daily-schedule/data.md) links here; it does not share records.
- No writes to the [Activity log](../activity-log/data.md).
