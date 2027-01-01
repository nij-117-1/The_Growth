# Activity log: data

## Stored records

**1. Activity log**
- Name: activity log entries.
- Storage: user-data namespace `activity-log` (file `activity-log.json` in the app data folder, under the user's folder; the data folder is `USER_DATA_DIR` or `DATA_DIR/user-data`).
- Owner key: the signed-in username from `validateIdentity()`. Never from the browser.
- Write frequency: each time a source app ticks, records or unticks something. Reads happen on every page view.

Fields of one entry:

- **key** (text, required, up to 200 characters): a stable id for one real-world completion, such as `habit:<id>:<day>`. The same key is counted once.
- **day** (text, required, `YYYY-MM-DD`): the calendar day of the completion.
- **at** (text or empty, ISO time): the time of completion, or empty when the source only knows the day.
- **source** (required, one of): `tasks`, `habits`, `path`, `gym`, `learning`, `practice`, `linguistic`, `skills`, `tools`. Shown as "Tasks", "Habits", "My Path", "Mind Gym", "Learning", "Practice", "Linguistic", "My Skills", "Tools".
- **area** (required, one of): `mind`, `knowledge`, `craft`, `language`, `discipline`, `body`, `people`, `life`. Shown as "Mind", "Knowledge", "Craft", "Language", "Discipline", "Body and safety", "People", "Life and work".
- **proof** (required, one of): `measured` (30 XP), `session` (20 XP), `self` (5 XP, at most 30 XP a day from self entries).
- **label** (text, up to 80 characters): a short neutral name such as "Memory round". It is never text the person wrote. If empty, the source name is used.
- **masterSubjectId** (optional text, up to 100 characters): the skill active when the entry was written.
- **minutes**, **correct**, **total** (optional whole numbers, 0 to 100,000): time and score details. Shown in the timeline when present.

The whole file holds at most 50,000 entries. When full, the oldest are dropped. Older files that do not match are cleaned: bad entries are skipped on read.

**2. Quest settings**
- Name: Quest switches.
- Storage: user-data namespace `activity-view` (file `activity-view.json`).
- Owner key: the signed-in username.
- Write frequency: when a switch changes on `/settings/quest` or the view switch is pressed.
- Fields:
  - **system** (true or false, default false): the Quest system (levels, XP, daily quests). Older files stored only `view: "quest"`; that is read as `system: true`.
  - **ui** (true or false, default false): the Quest interface look. It applies only while **system** is true.

## Example

Example (made-up values):

```text
activity-log entry
  key:    "habit:stretch-1:2026-12-30"
  day:    "2026-12-30"
  at:     "2026-12-30T07:42:00.000Z"
  source: "habits"
  area:   "body"
  proof:  "self"
  label:  "Stretch"
```

## Lifecycle

- **Created**: when a source app records completions. Recording the same key again replaces the earlier entry, so it never counts twice.
- **Changed**: an entry is replaced when its key is recorded again. The app does not edit entries by hand.
- **Deleted**: when a source app removes its key (for example when a habit is unticked, or when the food diary deletes its data). The activity page has no delete.
- **Exported**: this page has no export. The underlying file is in the app data folder.
- **Old records**: kept until the 50,000 limit is reached; then the oldest are dropped. The timeline shows the newest 100.

## Links to other apps' data

- Reads the skill progress (skill workspace) and the today list (for the Quest view).
- Written to by many apps. Examples: [../food-diary/data.md](../food-diary/data.md) writes "Food diary day" entries; [../promises/data.md](../promises/data.md) writes "Kept a promise"; [../brain-check-in/data.md](../brain-check-in/data.md) writes "Brain check-in".
