# Wait ten minutes: data

## Stored records

### 1. Parked record (this browser tab only)

- **Storage:** the tab's session storage, under the key "feel-wait:v1". It is cleared when the tab closes. It is never sent to the server.
- **Owner key:** none. It belongs to the tab.
- **Written:** when the person presses "Park it for 10 minutes", when a strength is changed, when a choice is made, and when the wait is stopped or reset. Roughly one write per action.

Fields:

- **text:** string. The words the person parked. Required (may be empty). Up to 2000 characters.
- **endAt:** whole number. The time the wait ends, in milliseconds since the start of 1970. Required and positive.
- **before:** whole number or null. Strength before waiting. Optional. 1 to 5.
- **after:** whole number or null. Strength after waiting. Optional. 1 to 5.
- **choice:** text or null. One of "send", "change", "drop". Null until the person chooses.
- **Set by:** the person (text and strengths) and the screen (endAt and choice).
- A record that does not match these rules is treated as no record.

### 2. Moment (per user, on the server)

- **Storage:** the per-user data file for the "gym.feel.inner" area, in the list called "moments". The file sits in the app data folder under the user-data area (`DATA_DIR/user-data`, or `USER_DATA_DIR` if that is set), inside the folder for the signed-in username.
- **Owner key:** the username from the session.
- **Written:** once per choice of "Do it calmly" or "Let it go", only when both strengths are set.
- **Capacity:** the list keeps the newest 500 moments.

Fields:

- **id:** text. A random identifier. Required. Set by the server.
- **createdAt:** text, an ISO time. Required. Set by the server.
- **family:** text or null. The feeling family. For this app it is always null.
- **action:** text. For this app it is always "wait".
- **change:** text. One of "better", "same", "worse". Derived from the two strengths: lower after is better, higher after is worse.
- **before:** whole number, 1 to 5, or null.
- **after:** whole number, 1 to 5, or null.

The words are not part of this record.

### 3. Activity entry (activity log)

- **Storage:** the activity log's own store, not the moments file.
- **Written:** once per choice when the moment is not saved (no strengths, or "Change it").
- **Fields written:** key (text beginning "drill:wait:" followed by a random identifier), day (date in YYYY-MM-DD form from the server's date), at (ISO time), source "gym", area "discipline", proof "self", label "Waited before acting".

## Example

> Example (made-up values): a parked record in the tab with text "Example words", endAt 1767225900000, before 4, after null, choice null. On the server after choosing "Let it go" with before 4 and after 2: one moment with id "ex-1", createdAt "2027-01-01T09:12:00.000Z", family null, action "wait", change "better", before 4, after 2.

## Lifecycle

- **Created:** the parked record when the wait is parked; the moment or activity entry when a choice is made.
- **Changed:** the parked record changes as the person edits strengths and chooses. A moment is never changed after it is saved.
- **Deleted:** the parked record is cleared by "Stop waiting and edit", "Change it", or "Start a new wait". Moments are deleted from the Feeling patterns page ("Delete all calm moments"); activity entries are removed by the activity log's own delete rules.
- **Exported:** not from this screen. The user-data export, if any, is outside this document.
- **Old records:** the parked record is replaced on each park. Unreadable parked records are ignored and the screen starts fresh.

## Links to other apps' data

- **Feeling patterns** reads the moments list (see `../feeling-patterns/README.md`).
- **Activity log** holds the activity entries (see `../activity-log/README.md`).
