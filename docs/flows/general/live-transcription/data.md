# Live Transcription: data

## Stored records

### 1. Sessions file (server, one per person)

- **Name:** the Live Transcription session file, namespace `live-transcription`.
- **Storage:** one JSON file in the app data folder: `<user-data folder>/<username>/live-transcription.json`. The user-data folder is `USER_DATA_DIR` if set, otherwise `DATA_DIR/user-data`.
- **Owner key:** the signed-in username, from `getCurrentIdentity()` on the server. The browser cannot choose it.
- **Write frequency:** on each new segment, rename, notes generation, session creation and deletion. Every change is a locked read-modify-write.
- **Limit:** 200 sessions per person. A new session over the limit is refused with the message **You have 200 sessions, the most that can be kept. Delete one you no longer need first.** Older sessions are not dropped.
- **Unreadable data:** the store refuses to write when the file cannot be read, with **Saved sessions could not be read. Nothing was changed.**, so no session is lost.

Top-level fields of the file:

- **sessions**: a list of sessions, newest first when listed.

### 2. Session

- **id**: text, a random identifier (UUID). Required. Set by the app.
- **title**: text, the session name. Required; up to 120 characters when renamed. Default **Session <date and time>** (for example `Session 1 Jan 2027, 09:00`). When the name is still the default, it is replaced by the first words of the first speech segment.
- **createdAt**: text, ISO date and time. Required. Set by the app.
- **updatedAt**: text, ISO date and time. Required. Set by the app on each change. The list is sorted by this value.
- **segments**: a list of segments (section 3). Required; may be empty.
- **notes**: the notes (section 4), or nothing. Set by the app on request.

### 3. Segment

- **index**: whole number, the position in the session. Required. Set by the browser when the audio is cut, and used to keep the order. A segment with an index that already exists is ignored.
- **text**: text, the transcribed words of the segment. Required. Set by the transcription service.
- **language**: text, or nothing. The language the transcription service reported for this segment. Set by the service. Nothing when the service reports none.
- **createdAt**: text, ISO date and time. Required. Set by the app when the segment is saved.

### 4. Notes

- **summary**: text. Two to four sentences, from the model.
- **keyPoints**: a list of text items. Main ideas, facts or decisions, in order. May be empty.
- **actionItems**: a list of text items. Tasks someone committed to. May be empty.
- **openQuestions**: a list of text items. Questions raised but not answered. May be empty.
- **generatedAt**: text, ISO date and time. Set by the app.

The model writes the first four fields. The app adds `generatedAt`. Every result is marked **AI-generated** in the page.

### 5. Browser-only state

- **Audio clips waiting to be sent:** held in the browser tab's memory (module level) until sent, retried or discarded. Not written to local storage or to the server. A reload loses them, and the page warns before leaving while clips are waiting.
- **Recording lock:** held by the browser (Web Locks), not saved.

## Example record

This is an **Example** of one session with made-up values.

```
sessions:
  - id: "7c1f0e2a-0000-4000-8000-000000000000"
    title: "Summer trip planning"
    createdAt: "2027-01-01T09:00:00.000Z"
    updatedAt: "2027-01-01T09:12:30.000Z"
    segments:
      - index: 0
        text: "Today we are covering three things."
        language: "en"
        createdAt: "2027-01-01T09:00:21.000Z"
    notes:
      summary: "The meeting planned the summer trip."
      keyPoints: ["Summer budget", "Travel dates"]
      actionItems: ["Book the hotel"]
      openQuestions: []
      generatedAt: "2027-01-01T09:13:00.000Z"
```

## What is sent out

- **To the person's transcription service (server, per segment):** the segment's audio only, as base64 WAV. The service is the one set up in AI Settings. The app sends no title, session id or earlier text with the audio.
- **To the AI model (server, on **Generate notes**):** the full transcript, which is the segment texts joined by line breaks, with the notes instructions. No title, no notes, no other session.
- **Nothing else** leaves the app. The Markdown download is saved on the device only.

## Data received

- From the transcription service: the text, the language and the model name, for each segment.
- From the AI model: the four note fields (structured).

## Lifecycle

- **Created:** a session on **New session**, on **Record** with no session selected, or **Create a session**. Segments are added while recording.
- **Changed:**
  - Segments are added in order; a repeated index is ignored.
  - The title changes on rename, or once from the default name when the first words are known.
  - Notes are replaced each time **Generate notes** or **Regenerate notes** succeeds.
- **Deleted:** **Delete** removes the session, its transcript and its notes from the file. Audio clips waiting for that session are dropped from the browser too.
- **Exported:** **Download** saves `<session title>.md` (the notes first, when there are any, then the transcript). **Copy** copies the transcript text. **Download audio** saves a waiting clip as `clip-<n>.wav`.
- **Old records:** no automatic expiry. A person may keep up to 200 sessions. Regenerated notes replace the earlier notes with no copy kept.

## Links to other apps' data

None. Sessions are private to this app. The Notes app keeps its own files.

## Open questions

- The session file has no retention period in the code. Retention is the person's choice (by deleting sessions).
- Waiting audio clips are lost on a reload; the page warns before leaving, which the code does. This was read from code, not run.
- The exact data the chosen transcription service keeps is set by that service; not checked.
