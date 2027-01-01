# Live Transcription

## Summary

Live Transcription records speech from the microphone, shows the words as they are turned into text, and can turn the finished session into structured notes. A session is one recording, with its transcript and its notes. Sessions are kept per signed-in person on the server, so they follow the person to any device.

The browser cuts the audio into short speech segments (each pause ends a segment), sends each segment to the person's own transcription service (set up in AI Settings), and saves the text with its position in the session. When the person asks, an AI model writes notes from the transcript: a summary, key points, action items and open questions.

## Where it is reached

- Navigation board: the General category, section **Tools**, as **Live Transcription** (`/general/live-transcription`). Source: `webui/src/features/navigation/lib/app-categories.ts`.
- Every URL:
  - `/general/live-transcription` (the only page of this app).
  - The segment upload route `/api/live-transcription/segments` is not a page. It is called by the page while recording.
- Redirects from old addresses (`MOVED_ADDRESSES` in `webui/src/features/navigation/lib/app-categories.ts`):
  - `/tools/live-transcription` goes to `/general/live-transcription`.
  - `/utilities/live-transcription` goes to `/general/live-transcription`.
- The General category hub (`/general`) lists it.
- Page title metadata: **Live Transcription | Tools**. The on-page title is **Live Transcription**.

## Sub-apps, tabs, and modes

- **Recording:** the **Record** button starts a recording in the selected session (or a new one) and **Stop** ends it. Only one browser tab may record at a time.
- **Transcript** panel: the text, with **Copy** and **Download** (a Markdown file).
- **Notes** panel: the AI notes, with **Generate notes** or **Regenerate notes**.
- **Sessions list:** the list of sessions, with **New session** and a delete control for each session.
- None of these are separate addresses or apps.

## Access

- The page sits in the `(authenticated)` route group. The layout checks sign-in (`validateIdentity`) and account readiness (`requireAccountReady`).
- The page reads the signed-in identity and loads that person's sessions on the server.
- Every session action checks the identity again (`getCurrentIdentity`). A session is only read or changed under the signed-in username.
- The segment route returns **Sign in again to continue.** (status 401) when the identity check fails.
- Recording needs transcription set up. Without it, **Record** is blocked with **Record is off until transcription is set up in AI Settings.**

## Exits and outcomes

- **Stop:** ends the recording. The last words are still sent. The toast reads **Recording stopped and saved. Generate notes when you are ready.**, or **Recording stopped. Some audio is not saved yet.** when a clip is waiting.
- **Copy** and **Download:** the transcript as text, or as a `<session title>.md` file. The Markdown file has the notes first (when there are any), then the transcript.
- **Rename:** edit the session name in place (the name field is labelled **Session name**).
- **Delete:** removes the session, its transcript and its notes after a browser confirmation.
- **Retry** and **Discard:** for audio clips that did not reach the transcription service. Held in the browser tab until sent or discarded.
- **Outcomes:**
  - A live transcript, growing after each pause.
  - Notes (summary, key points, action items, open questions), marked **AI-generated**.
  - Failures as messages (for example the microphone error texts).

## Index

- `architecture.md`: parts, the server and browser split, the request paths, and the external services.
- `flow.md`: steps and the page specification.
- `design.md`: layout, patterns, colour roles, and interaction rules.
- `data.md`: the session record, segments, notes, and data sent to the transcription and AI services.
- `requirements.md`: numbered requirements with status.
- Architecture of the whole webui: `../../../webui/architecture.md`.

## Open questions

- Microphone behaviour, the segment cutting and the upload retries were read from code. They were not run with a real microphone or a real transcription service.
- The code says the browser only allows the microphone on a secure (https) address, and shows **The browser only allows the microphone on a secure (https) address. Open this app over https.** otherwise. This was read from code, not tested.
- Only one tab may record at a time. The lock uses the browser's Web Locks API, which the code says is unavailable without a secure context; in that case recording is allowed without the lock. Not tested.
- The layout at phone widths and the sessions list toggle were not run in a browser.
