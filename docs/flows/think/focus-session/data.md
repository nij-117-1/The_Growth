# Focus session: data

## Stored records

The app keeps three kinds of record.

1. **Saved focus sessions** (server). One list per learner, in the per-user data store under the namespace `gym.focus`. The file is `<username>/gym.focus.json` under the user data folder, which lives under `DATA_DIR`. Owner key: the signed-in learner's name from `validateIdentity()`. Written with a locked read-change-write (`updateUserData`). Newest first. Source: `webui/src/features/gym/focus/lib/store.ts`, `webui/src/features/user-data/lib/user-data-store.ts`.
2. **Running session** (browser). The current timer is kept in the browser's local storage under the key `gym.focus.running` (through `useStoredText`). Owner key: none; it belongs to the browser. Not sent to the server until the session is saved.
3. **Records written to other features** (server, on save and delete). A practice-log entry, a progress record, and an activity-log entry. See "Links to other apps' data" below.

## Fields

### Saved focus session (`FocusSession`, `webui/src/features/gym/focus/lib/focus.ts`)

- **id**: text, 8 to 64 characters, lower-case letters, digits, and hyphens. Made in the browser for each run. Set by the app. Used to stop a double save.
- **at**: date and time as text (ISO format). Set by the server at save time.
- **task**: text, 1 to 200 characters after trimming. What the learner planned to focus on. Set by the person (typed, or chosen from a recent task).
- **minutes**: whole number, 1 to 45. How long the session ran (spent minutes, rounded, at least 1). Set by the app from the timer when "Finish" is pressed; the learner cannot edit it.
- **distractions**: whole number, 0 to 999. The count from "I got distracted". Set by the person.
- **went**: one of hard, okay, good. "How did it go?". Set by the person.

The list holds up to 300 sessions (`FOCUS_LIMIT`). The page shows the first 10.

### Running session (browser, `Running` in `lib/focus.ts`)

- **id**: text. **task**: text. **planned**: whole number (10, 15, 25, or 45). **startedAt**: number (milliseconds since 1970). **distractions**: whole number.
- Parsed with `parseRunning`; text that does not match is treated as no running session.

## Example

Example (made-up values, not real data):

```
id:          "k3f9x2ab"
at:          "2027-01-01T09:30:00.000Z"
task:        "Read chapter 3"
minutes:     25
distractions: 2
went:        "good"
```

## Lifecycle

- **Created**: a running session is created on "Start" (in the browser). A saved session is created on "Save session" (server). The saved session's id must be new, so a repeat save does nothing.
- **Changed**: the distraction count changes on each tap (browser). The saved list is changed only by save and delete.
- **Deleted**: "Discard this session" (two taps) removes the running session only. "Delete" (two taps) on a saved session removes it from the list and its activity entry.
- **Old records**: the list keeps at most 300 sessions. The page shows the latest 10 and the week totals.
- **Exported**: none found.

## Links to other apps' data

The save action writes to these features (each is owned by its own feature; this app only calls them):

- **Practice log** (`webui/src/features/practice/lib/store.ts`, `logPractice`): an entry with kind "think", activity "focus-session", zero correct and zero total. Errors are ignored.
- **Progress record** (`webui/src/features/progress/lib/store.ts`, `recordSession`): key `gym:focus:{id}`, area "focus", the minutes in one field and the distraction count in the other, and a "mind" log entry labelled "Focus session". Its exact fields are in the progress feature.
- **Activity log** (`webui/src/features/activity-log/lib/store.ts`, `removeActivity`): on delete, removes the entry with key `gym:focus:{id}`.

The app reads no other app's records to show its page.

## Sent outside the app

- Nothing. No model or external service is called. Data stays on the server and in the browser.
