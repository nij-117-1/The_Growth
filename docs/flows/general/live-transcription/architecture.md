# Live Transcription: architecture

## Parts

- **Page route** `webui/src/app/(authenticated)/general/live-transcription/page.tsx`: a dynamic server component. It reads the signed-in identity, loads the person's sessions, reads the speech settings (whether transcription is set up), and passes them to the client app. It also sets the setup hint shown when transcription is not set up.
- **LiveTranscriptionApp** `webui/src/features/utilities/live-transcription/components/LiveTranscriptionApp.tsx` (client): the sessions list, the selected session, the recording controls, the transcript and notes panels, the unsent-clips panel, and the toasts. Holds the session list in the browser and keeps it up to date.
- **SessionList**, **TranscriptPanel**, **NotesPanel**, **UnsentClips** (same folder, client): the sessions list, the transcript with **Copy** and **Download**, the notes with **Generate notes**, and the clips waiting to be sent.
- **useLiveRecorder** `.../hooks/use-live-recorder.ts` (client hook): opens the microphone, runs an audio worklet (`/live-transcription/pcm-capture.js`), cuts the audio into segments, and hands each segment to the upload queue. Has a 10-second timer for a quiet microphone warning.
- **Segmenter** `.../lib/segmenter.ts` (pure): decides where a segment starts and ends, from the loudness of each 20 ms frame. Constants: a segment ends after 700 ms of quiet, is cut at 15 seconds at most, and must hold at least 400 ms of speech. It keeps 300 ms before and 200 ms after speech.
- **Upload queue** `.../lib/upload-queue.ts` (client, module level): sends each segment to the segments route, with two retries (after 1.5 s and 5 s) and a 120-second timeout. Keeps failed clips in the browser tab only, until the person retries or discards them.
- **Recording lock** `.../lib/recording-lock.ts` (client): uses the browser's Web Locks API so only one tab records at a time.
- **Mic errors and record hints** `.../lib/mic-error.ts`, `.../lib/record-hint.ts` (pure): turn microphone errors and blocked states into plain sentences.
- **Export** `.../lib/export.ts` (pure): builds the Markdown file from a session.
- **Title** `.../lib/title.ts` (pure): replaces the default session name with the first words of the speech, once it is the default.
- **Store** `.../lib/store.ts` (server-only): reads and writes the person's sessions in one file, with locked updates. Limits the number of sessions to 200.
- **Server actions** `.../actions/sessions.ts` (Server Actions): load, create, rename and delete sessions, and generate notes.
- **Route handler** `webui/src/app/api/live-transcription/segments/route.ts`: receives one segment (WAV file, session id and position), transcribes it, and appends the text to the session.
- **Shared speech** `webui/src/features/ai/lib/speech.ts` (server-only): calls the person's transcription endpoint (from AI Settings) with the audio. `webui/src/features/ai/actions/speech.ts`: reads the speech settings for the page.
- **Shared user-data store** `webui/src/features/user-data/lib/user-data-store.ts`.

## Server and browser split

- **Browser:** the microphone, the segment cutting, the upload queue, the session list on screen, copying and downloading, and the recording lock.
- **Server:** the session file, the segment route (which calls the transcription endpoint), the notes action (which calls the AI model), and the identity checks. The transcription and model keys stay on the server.
- **Why it matters:** audio leaves the browser only as short WAV segments, sent to the app's own route, which then sends them to the person's transcription endpoint. Segment positions are set in the browser, and the server keeps only the first segment for each position, so a retried upload cannot duplicate text.

## Request paths

Recording a segment:

```
Record → startRecording → acquireRecordingLock (one tab only)
  → useLiveRecorder: microphone → worklet → segmenter (speech start and end)
  → clip { sessionId, index, wav } → upload queue
  → POST /api/live-transcription/segments (multipart: file, sessionId, index)
  → getCurrentIdentity → getSession (must exist for this person)
  → transcribeForUser (the person's transcription endpoint, WAV as base64)
  → appendSegment (ignores an index already saved) → { segment, model }
  → browser: the transcript shows the new segment
```

Generating notes:

```
Generate notes → generateNotesAction (server action)
  → getCurrentIdentity → getSession → join the segment texts
  → getLlmForCurrentUser({ tier: "light" }) → runStructured (section "Transcript", schema notesSchema)
  → model returns summary, key points, action items, open questions (one forced tool call, save_session_notes)
  → setNotes (adds generatedAt) → browser shows the notes, marked AI-generated
```

Sessions:

```
Load (page) → listSessions (newest first, by updatedAt)
New session / Rename / Delete → server actions → store (locked update)
```

## Connections to other apps

- Notes: the app does not write to the Notes app. Its own exported Markdown file is a download the person keeps.
- Shared speech settings: the transcription endpoint is set in AI Settings, which the other voice features also use.

## AI and external calls

- **Transcription (server, per segment):** the segment's WAV audio, as base64, goes to the person's transcription endpoint from AI Settings. The app sends the audio only; no session text or name is sent with it. The endpoint returns the text, the language and the model name. If it returns no text, the app says **No speech detected in this segment.** and keeps nothing for that segment.
- **Notes (server, on request):** the full transcript text (the segment texts joined by line breaks) goes to the AI model, with the instructions to write notes in the transcript's language and not to add anything the transcript does not say. Temperature 0.2; up to 2,000 output tokens.
- **What comes back:** the transcript text, and for notes a structured result (summary, key points, action items, open questions). The person sees **AI-generated** beside the notes.
- **On failure:**
  - Transcription not set up: the page asks for setup in AI Settings (**Transcription needs a base URL, model and API key. Set them in AI Settings.** on the page; **needs a base URL. Set it in AI Settings.** from the speech settings).
  - Segment too large: **The segment is too large.**
  - Upload failure: the clip stays in the browser tab, with the message and **Retry** and **Discard**.
  - Notes failure: an alert with the message.
- eu-compliance-review applies: recordings of people, and the transcript text sent to the AI model, are personal data.
