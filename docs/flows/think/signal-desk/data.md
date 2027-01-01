# Signal Desk: data

Signal Desk keeps two kinds of data: the open set in this browser, and a running record on the server. The set's answers are sealed on the server and are not stored as a file.

## Stored records

### 1. Open set (this browser only)

- Name: the open set, key `gym.signals.<account name>` in this browser's local storage.
- Storage: this browser only. Not written to the server as a whole.
- Write frequency: on each judgement, each slip opened, each new set, and after marking (then cleared).
- Cleared: after marking, and when the person changes the level with no judgements, or discards the set.

Fields:

- `token`: text. The sealed set (see section 3). The only link from the browser to the answers.
- `texts`: a list of eight texts. The messages as shown. Set by the server when the set is made.
- `flags`: a list of eight entries. Each is `true` (coded), `false` (clean), or empty (not yet judged). Set by the person.
- `index`: a number from 0 to 7. The slip open on the desk. Set by the person (when a slip or a judgement moves it).
- `level`: a number, 1 to 3. The level the set was made at. Set by the app.

The open set is read back only when it has the right shape (eight texts, eight flags, a valid level, and a token). A damaged value is ignored, and the desk starts empty.

### 2. Record (server)

- Name: Signal Desk record, namespace `gym.codes-signals`.
- Storage: one JSON file per account, in the user-data folder under the app data folder (`DATA_DIR`, with `USER_DATA_DIR` able to change the folder). The file is `gym.codes-signals.json` in a folder for the account.
- Owner key: the signed-in username from `validateIdentity()`.
- Write frequency: once per marked set (first marking only). Read once per page load.

Fields:

- `hits`: whole number. Coded messages flagged. Set by the app.
- `misses`: whole number. Coded messages passed as clean. Set by the app.
- `falseAlarms`: whole number. Clean messages flagged. Set by the app.
- `cleared`: whole number. Clean messages passed. Set by the app.
- `done`: a list of set ids already counted. Keeps the newest 200. Set by the app. Stops a set being counted twice.
- `recent`: a list of the latest sets, at most 12 (`RECENT_SETS`). Each has `level` (1 to 3), `right` (messages right), and `total` (messages in the set, eight). Set by the app. Optional: absent in records saved before this was kept.
- `kinds`: for each code seen, `seen` (whole number, messages in that code) and `caught` (whole number, flagged). Set by the app. Optional.

Negative or non-number values are read as zero when the record is read. A `recent` entry with an unknown level or zero total is dropped.

### 3. Sealed set token (server, inside the token)

- Name: the set token, sent to the browser as text.
- Contents, once opened on the server: `owner` (the account name), `id` (a random UUID), `seed` (a random whole number below 2 to the 31st power), and `level` (1 to 3).
- Sealed with the app's AES-256-GCM helper. The key is not stored in this app's data.
- Not written to any file. The browser holds the token until the set is marked or discarded.
- The set's eight messages and their answers are rebuilt from the seed on the server, at marking. The server does not store them.

### 4. Practice log entry and dated result (shared, written on the first marking)

- Practice log (`gym.practice`): kind `think`, activity `signals`, `correct` (hits plus cleared), `total` (eight), `ms` (null).
- Dated result (`gym.results`): key `gym:signals:<set id>`, area `think`, activity "Signal Desk", `correct`, `total` (eight).
- Activity-log entry: label "Signal Desk", area `mind`, proof `measured`, `correct`, `total` (eight).
- If these writes fail, the error is logged on the server. The record still counts, and the person is not shown an error.

## Example

Example (made-up values):

```
gym.codes-signals.json
  hits: 5
  misses: 1
  falseAlarms: 1
  cleared: 9
  done: [ "(set id)", "(set id)" ]
  recent: [ { level: 1, right: 6, total: 8 }, { level: 2, right: 7, total: 8 } ]
  kinds: { caesar: { seen: 2, caught: 2 }, reversed: { seen: 3, caught: 2 } }
```

With these values the record reads "Coded messages caught: 83%" (5 of 6) and "Clean messages wrongly flagged: 10%" (1 of 10).

## Lifecycle

- **Open set**: created when a set is made. Changed on each judgement, slip opened, or change of level. Cleared on marking, on discarding, and on a level change with no judgements.
- **Sealed token**: created with each set. It is no longer needed after marking. Nothing keeps it on the server.
- **Record**: created on the first marking. Changed on each first marking. A set already counted is not added again.
- **Deleted**: no delete button for the record is shown in this app. Whether another screen deletes it was not checked.
- **Exported**: no export is found in this app.
- **Old records**: counts are read as whole numbers, `done` keeps the newest 200 ids, and `recent` keeps the latest 12.

## Links to other apps' data

- The practice log and dated results are read by My progress and the Daily session.
- Codebreaker keeps its own record (`gym.codes`). Signal Desk does not change it.
