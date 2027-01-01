# Codebreaker: data

Codebreaker keeps a progress record on the server, and the open case in this browser.

## Stored records

### 1. Progress record (server)

- Name: codebreaking progress, namespace `gym.codes`.
- Storage: one JSON file per account, in the user-data folder under the app data folder (`DATA_DIR`, with `USER_DATA_DIR` able to change the folder). The file is `gym.codes.json` in a folder for the account.
- Owner key: the signed-in username from `validateIdentity()`.
- Write frequency: once per counted check or counted solution request. Read once per page load.

Fields:

- `level`: integer, 1 to 3. Defaults to 1. Set by the app.
- `streak`: integer, 0 or 1. Defaults to 0. Set by the app. Set to 1 after one clean solve at the current level.
- `kinds`: one entry per method (seven methods). Each has:
  - `tried`: integer. Counted cases with this method.
  - `identified`: integer. Counted cases where the method was named right.
  - `solved`: integer. Counted cases where the message was decoded.
- `done`: a list of case ids already counted, at most the newest set of ids. Set by the app. Stops a case being counted twice.

Allowed values come from `features/gym/codes/lib/progress.ts` and `ciphers.ts`.

### 2. The open case (this browser only)

- Name: the case, key `gym.codes.<account name>` in this browser's local storage.
- Storage: this browser only. Not sent to the server as a whole.
- Write frequency: on each change of the method, answer, reason, worksheet, hint, check result, and debrief.

Fields:

- `view`: the case as shown. `token` (text, the sealed case; the only link to the answer), `level` (1 to 3), `sender` (text), `scene` (text), `ciphertext` (text, the encrypted message for display), `options` (the methods offered at this level), `source` (`ai` or `ready`), and `notice` (text, optional).
- `kind`: text, the method the person chose. Empty until chosen.
- `answer`: text, up to 200 characters. The decoded message the person typed.
- `reasoning`: text, up to 1000 characters. The optional reason. Sent to the AI model only when the person asks for a debrief.
- `hints`: a list of text, up to three hints.
- `result`: the last check: `identified` (yes or no), `solved` (yes or no), `solution` (a list of steps, only when solved or revealed), `counted` (yes or no), and the progress record.
- `debrief`: `wentWell`, `tryNext`, `habit` (text), when asked for.
- `filled`: the worksheet letters, by symbol.
- `moved`: the level change from the last counted check, with `to` (level) and `up` (yes or no), optional.

### 3. Sealed case token (server, inside the token)

- Name: the case token, sent to the browser as text.
- Contents, once opened on the server: `owner` (the account name), `id` (a random id), `level`, `kind` (the method), `plaintext` (the plain message), and `shift` (a number for the Caesar method).
- Sealed with the app's AES-256-GCM helper. The key is not stored in this app's data.
- Not written to any file. The browser holds the token.

### 4. Practice log entry and dated result (shared, written on a counted check)

- Practice log (`gym.practice`): kind `think`, activity `codes`, `correct` (1 or 0), `total` (1), `ms` (null).
- Dated result (`gym.results`): key `gym:codes:<case id>`, area `think`, activity "Codebreaker", `correct`, `total` (1).
- Activity-log entry: label "Codebreaker", area `mind`, proof `measured`, `correct`, `total` (1).

## Example

Example (made-up values):

```
gym.codes.json
  level: 2
  streak: 1
  kinds:
    caesar:  { tried: 3, identified: 2, solved: 2 }
    reversed: { tried: 4, identified: 4, solved: 3 }
  done: [ "(case id)", "(case id)" ]
```

## Lifecycle

- **Created**: the progress record on the first counted check. The open case is created when a case is opened.
- **Changed**: the progress record on each counted check. The open case on each change in the browser.
- **Case replaced**: opening a new case replaces the open case in the browser. The first press on an open case with work in it asks for a second press (see `flow.md`). The old case's progress is kept, and its counted outcome stays in the record.
- **Closed**: a solved or revealed case is closed. It stays in the browser until the next case is opened.
- **Deleted**: no delete button for the progress record. The open case is removed when the next case is opened.
- **Exported**: no export is found in this app.
- **Old records**: the progress reader clamps levels and counts to their ranges. The done list keeps the newest ids only.

## Links to other apps' data

- The practice log and the dated results are read by My progress and the Daily session.
- Signal Desk keeps its own record, separate from this one.
