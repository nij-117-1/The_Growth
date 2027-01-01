# Maths track: data

## Stored records

### 1. Maths record (saved progress)

- Name: maths progress, namespace `gym.maths`.
- Storage: one JSON file per account, in the user-data folder under the app data folder (`DATA_DIR`, with `USER_DATA_DIR` able to change the folder). The file is `gym.maths.json` in a folder for the account.
- Owner key: the signed-in username from `validateIdentity()`.
- Write frequency: once per saved round. Read once per page load.

Fields:

- `topics`: one entry for each of the ten topics (`addsub`, `multiply`, `divide`, `fractions`, `percent`, `change`, `ratio`, `units`, `chance`, `data`). Each has:
  - `level`: integer, 1 to 3. Defaults to 1. Set by the app.
  - `streak`: integer, 0 or 1. Defaults to 0. Set by the app.
  - `answered`: integer, 0 or more. Count of counted answers for the topic. Set by the app.
- `review`: a map from keys like `addsub:2` (topic, colon, level) to an object with:
  - `box`: integer, 0 to 5. The review box. Set by the app.
  - `dueAt`: text, an ISO time. When the kind is next due. Set by the app.
  - Keys that are not exactly a topic and level from 1 to 3 are dropped when read.
- `placed`: yes or no. True once the starting check is done. Set by the app.

### 2. Round in this tab (not saved on the server)

- Name: the open round, stored under a key that includes the account name.
- Storage: this tab's session storage only. Gone when the tab closes.
- Write frequency: on each answer and each change of the typed answer.
- Fields: `id` (text, an id made in the browser), `mode` (a topic, `placement`, or `review`), `queue` (the list of kinds in order), `index`, `question`, `typed`, `checked`, `hinted`, `answers`, `marks`, `missed`.
- The round is read back only when it has the right shape. A damaged value is ignored, and the start page does not show it as paused.

### 3. Practice log entry (shared)

- Name: practice log, namespace `gym.practice`.
- Written once per saved round.
- Fields: `kind` (`think`), `activity` (text, `maths:` followed by the mode: a topic id, `placement`, or `review`), `correct` (number of counted answers right), `total` (number of counted answers), `ms` (null).
- Cap: the newest 5000 entries are kept for the whole account.

### 4. Dated result and activity-log entry (shared)

- Name: gym results, namespace `gym.results`, and the activity log.
- Written once per saved round, with the key `gym:maths:<round id>`.
- Result fields: `area` (`maths`), `activity` (the mode's title: a topic title, "Starting check", or "Missed ones again"), `correct`, `total`.
- Activity-log fields: label "Maths: <title>", `area` `mind`, `proof` `measured`, `correct`, `total`.

## Example

Example (made-up values):

```
gym.maths.json
  topics:
    addsub:   { level: 2, streak: 1, answered: 14 }
    percent:  { level: 1, streak: 0, answered: 4 }
    (other topics, same shape)
  review:
    "percent:1": { box: 1, dueAt: "2027-01-03T08:00:00.000Z" }
  placed: true
```

## Lifecycle

- **Created**: the first saved round creates the file. Until then, the page reads defaults: every topic at level 1, nothing due, not placed.
- **Changed**: on each saved round. The starting check sets `placed` to true and each topic's level from its single question.
- **Review items**: added on a miss. Moved on a right answer when due. Removed after a right answer in the last box.
- **Tab round**: created when a round starts. Removed when the round is saved, discarded, or stopped. Kept while paused.
- **Deleted**: no delete button for the record is shown in this app. Whether any other screen deletes it was not checked.
- **Exported**: no export is found in this app.
- **Old records**: levels and counts are clamped to their ranges when read. Review keys in the wrong form are dropped.

## Links to other apps' data

- The practice log is read by the Daily session and the Think hub's strip.
- The dated results are read by My progress.
- The review rule is the same box rule used by the memory questions. The two records are separate.
