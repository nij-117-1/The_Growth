# Record and listen: data

This tool has two kinds of stored record. The takes (the audio) are kept only in this browser. The practice result is kept on the server in the person's own files. The server never receives the audio.

## 1. Takes (browser only)

- **Storage**: this browser's own database, named `studio-takes`, with one store named `takes`. It lives in the browser profile, not in the app data folder and not on the server.
- **Owner key**: the signed-in person's username, passed from the server page to the screen and stored beside each take. Takes are listed only for the matching owner.
- **Written**: once when a take ends and is kept.
- **Read**: when the page opens, all takes for the owner are read, oldest first.
- **Deleted**: when the person confirms Delete.

Fields of each take:

- **id**: text, a random identifier made in the browser. Required. Key of the store. Meaning: which take this is.
- **owner**: text, the signed-in person's username. Required. Meaning: which person the take belongs to on this browser.
- **at**: text, a date and time in ISO form, set in the browser when the take ends. Required. Meaning: when the take was made.
- **blob**: binary audio. Required. The recording, in the audio format the browser supports (for example WebM or MP4). Made from the microphone input; not compressed by the app.

Limits:

- **Takes per person**: 20 (`MAX_TAKES` in `webui/src/features/gym/studio/lib/takes.ts`). At 20 the screen stops new recordings until one is deleted.
- **Length of one take**: three minutes (`MAX_SECONDS` in `webui/src/features/gym/studio/components/Recorder.tsx`). The take stops by itself at that point.
- **Audio settings**: echo cancellation, noise suppression, and automatic gain control are all off when the microphone is opened, so singing and instruments are not changed.

## 2. Practice log entry (server)

- **Storage**: the per-person file named `gym.practice` (namespace `gym.practice`), kept as a JSON file in the app data folder. The folder is set by `USER_DATA_DIR`, or by `DATA_DIR` with a `user-data` subfolder.
- **Owner key**: the signed-in person's username, taken from the server's identity check.
- **Written**: once when each take ends and is kept, and once when the Music page's "I did it" button is pressed (see below).
- **Read back**: on each visit. The Music studio plan counts today's "record" entries to mark "Sing or play" as done.

Fields:

- **at**: text, a date and time in ISO form. Required. Set by the server.
- **kind**: text. Always `studio`.
- **activity**: text. Always `record`.
- **correct**: whole number, always 0 for this tool.
- **total**: whole number, always 0 for this tool.
- **ms**: number or empty (null). Always empty.

The save action accepts the activity name `record` with 0 and 0 (`webui/src/features/gym/studio/actions.ts`).

## 3. Activity log entry (server)

- **Storage**: the per-person file named `activity-log`, in the same folder.
- **Owner key**: the same username.
- **Written**: once for each practice result above, as a separate record.

Fields:

- **key**: text. Required. Made as `gym:studio:` followed by a random identifier.
- **day**: text, date only (YYYY-MM-DD), set on the server.
- **at**: text, a date and time in ISO form, set on the server.
- **source**: text. Always `gym`.
- **area**: text. Always `craft`.
- **proof**: text. Always `measured`.
- **label**: text. Always `Studio drill`.
- **masterSubjectId**: text or empty. The active skill at the time of saving.
- **correct** and **total**: 0 and 0.

## 4. The "I did it" button (Music studio page)

- The Music studio page's plan card shows a button "I did it" on the "Sing or play" step when that step is not yet done (`webui/src/features/gym/studio/components/TodayMusic.tsx`). Pressing it saves the same practice result as a take (activity `record`, 0 and 0), without recording anything. It is the only other writer of this kind of result.

## Lifecycle

- **Takes created**: when a take ends and is kept.
- **Takes changed**: never. A take is not edited.
- **Takes deleted**: only when the person confirms Delete. Deleting removes the take from this browser only.
- **Takes on sign-out**: the code that takes the person out of the app does not touch these takes (read from `takes.ts` and `Recorder.tsx`; not tested). They stay in this browser's database and are shown again to the same person on the same browser.
- **Takes on browser data clearing**: clearing this site's data or the browser's data removes them. The on-screen note says so: "Clearing browser data removes them."
- **Practice results**: created when a take ends, or when "I did it" is pressed. Never changed. The practice log keeps its newest 5,000 entries (`LOG_LIMIT` in `webui/src/features/gym/practice/lib/log.ts`). The activity log keeps its newest 50,000 entries.
- **Export**: this tool has no export. Takes are not sent anywhere.

## Links to other apps' data

- **Reads**: its own practice-log entries (activity `record`) and the takes in this browser.
- **Music plan**: "Sing or play" is done for the day when a `record` practice result exists for today (`webui/src/features/gym/studio/lib/ladder.ts`).
- **Shares the practice log** with the other drills and with the Practice Log app (the Practice Log app is in the organise category and is not documented in this folder yet).
- **Writes to the activity log**, which is read by the activity log screens.

## Example record

Example take in the browser database (made-up values; the audio is not shown):

```json
{"id": "3e8c-example", "owner": "example-user", "at": "2027-01-03T12:00:00.000Z", "blob": "<binary audio>"}
```

Example practice result (made-up values, not real data):

```json
{"at": "2027-01-03T12:02:00.000Z", "kind": "studio", "activity": "record", "correct": 0, "total": 0, "ms": null}
```

Matching activity-log entry (example):

```json
{"key": "gym:studio:b71a-example", "day": "2027-01-03", "at": "2027-01-03T12:02:00.000Z", "source": "gym", "area": "craft", "proof": "measured", "label": "Studio drill", "correct": 0, "total": 0}
```
