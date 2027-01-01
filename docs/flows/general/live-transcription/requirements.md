# Live Transcription: requirements

Status key: Built (code does it and the check was read), Partial, Not built, Unknown.

## Functional

- **LIVE-TRANSCRIPTION-FR-01** Built. A person can record speech and see it as text after each pause.
  - Acceptance: pressing **Record** then speaking, then a pause, adds text to **Live transcript** under the session.
  - Source: `webui/src/features/utilities/live-transcription/components/LiveTranscriptionApp.tsx`; `hooks/use-live-recorder.ts`; `lib/segmenter.ts`.
- **LIVE-TRANSCRIPTION-FR-02** Built. Each speech segment is sent to the person's transcription service through the app's segment route, and saved with its position.
  - Acceptance: a segment upload returns `{ segment, model }`; the session holds the segment with its index.
  - Source: `webui/src/app/api/live-transcription/segments/route.ts`; `lib/store.ts` (`appendSegment`).
- **LIVE-TRANSCRIPTION-FR-03** Built. Segments are kept in order, and a repeated position is not saved twice.
  - Acceptance: uploading the same index twice leaves one segment.
  - Source: `lib/store.ts` (`appendSegment`, index check).
- **LIVE-TRANSCRIPTION-FR-04** Built. Recording is refused until transcription is set up, with the reason shown.
  - Acceptance: with transcription not set up, **Record** is blocked with **Record is off until transcription is set up in AI Settings.**; pressing **Record** shows **Set up transcription in AI Settings first.**
  - Source: `LiveTranscriptionApp.tsx`; `lib/record-hint.ts`; `webui/src/app/(authenticated)/general/live-transcription/page.tsx`.
- **LIVE-TRANSCRIPTION-FR-05** Built. Only one browser tab records at a time where the browser supports the lock.
  - Acceptance: a second tab's **Record** shows **Another tab is already recording. Stop it there first.**
  - Source: `lib/recording-lock.ts`; `hooks/use-live-recorder.ts`.
  - Note: without the Web Locks API, the code allows recording without the lock (read from code).
- **LIVE-TRANSCRIPTION-FR-06** Built. A session can be created, renamed, selected and deleted.
  - Acceptance: **New session** adds a session; the name field saves a new name; **Delete** (after the browser confirm) removes it, with the toast **Session deleted.**
  - Source: `actions/sessions.ts`; `lib/store.ts`; `LiveTranscriptionApp.tsx`.
- **LIVE-TRANSCRIPTION-FR-07** Built. A session's name is replaced by the first words of the speech, while the name is still the default.
  - Acceptance: a default-named session shows the first words after the first segment is saved.
  - Source: `lib/title.ts` (`titleFromFirstWords`); `lib/store.ts` (`appendSegment`).
- **LIVE-TRANSCRIPTION-FR-08** Built. Notes (summary, key points, action items, open questions) can be generated from the transcript on request.
  - Acceptance: **Generate notes** shows **Notes ready.** and the four note parts; each part is marked **AI-generated**.
  - Source: `webui/src/features/utilities/live-transcription/actions/sessions.ts` (`generateNotesAction`); `components/NotesPanel.tsx`.
- **LIVE-TRANSCRIPTION-FR-09** Built. Notes are refused when there is no speech yet.
  - Acceptance: on an empty session, the **Generate notes** button is disabled and shows the hint **Notes are generated from the transcript. Record some speech first.**; no model call is made. If the action is called anyway, it returns **There is no speech in this session yet.**
  - Source: `NotesPanel.tsx` (`disabled={... || !hasSpeech}`, hint); `actions/sessions.ts`.
- **LIVE-TRANSCRIPTION-FR-10** Built. Notes cannot be generated while recording.
  - Acceptance: with recording on, **Generate notes** is disabled and shows **Stop recording and wait for the last words to generate notes.**
  - Source: `NotesPanel.tsx` (`disabled` hint).
- **LIVE-TRANSCRIPTION-FR-11** Built. The transcript can be copied and downloaded as Markdown.
  - Acceptance: **Copy** shows **Transcript copied.**; **Download** saves `<session title>.md` with the notes first (when there are any) and the transcript.
  - Source: `components/TranscriptPanel.tsx`; `lib/export.ts` (`sessionToMarkdown`).
- **LIVE-TRANSCRIPTION-FR-12** Built. Audio that cannot be sent is held in the tab and can be retried, downloaded or discarded.
  - Acceptance: a failed clip shows **N not saved yet** with **Retry**, **Download audio** and **Discard**; **Discard** asks the browser to confirm.
  - Source: `components/UnsentClips.tsx`; `lib/upload-queue.ts`.
- **LIVE-TRANSCRIPTION-FR-13** Built. The upload queue retries a failed segment twice before keeping it.
  - Acceptance: retries are scheduled after 1.5 seconds and 5 seconds; after that the clip moves to the unsent list.
  - Source: `lib/upload-queue.ts` (`RETRY_DELAYS_MS`).
- **LIVE-TRANSCRIPTION-FR-14** Built. The page warns before leaving while audio is waiting.
  - Acceptance: with a clip queued or unsent, leaving the page shows the browser's leave warning.
  - Source: `lib/upload-queue.ts` (`warnBeforeLeaving`).
- **LIVE-TRANSCRIPTION-FR-15** Built. Sessions are limited to 200 per person, and the app refuses a new one over the limit.
  - Acceptance: with 200 sessions, **New session** shows **You have 200 sessions, the most that can be kept. Delete one you no longer need first.**
  - Source: `lib/store.ts` (`MAX_SESSIONS`, `SessionLimitError`).
- **LIVE-TRANSCRIPTION-FR-16** Built. Every session action and segment upload runs under the signed-in person only.
  - Acceptance: the store reads and writes under the username from `getCurrentIdentity`; the segment route returns **Sign in again to continue.** (401) without a session.
  - Source: `actions/sessions.ts`; `app/api/live-transcription/segments/route.ts`.
- **LIVE-TRANSCRIPTION-FR-17** Built. Segments larger than 10 MB are refused.
  - Acceptance: an upload over 10 MB returns **The segment is too large.**
  - Source: `app/api/live-transcription/segments/route.ts` (`MAX_BYTES`).
- **LIVE-TRANSCRIPTION-FR-18** Built. A segment with no speech is not kept as text.
  - Acceptance: an empty transcription returns **No speech detected in this segment.** and adds nothing.
  - Source: `app/api/live-transcription/segments/route.ts`.
- **LIVE-TRANSCRIPTION-FR-19** Built. Notes and the transcript are marked AI-generated where the model produced them.
  - Acceptance: the notes heading has the label **AI-generated**.
  - Source: `components/NotesPanel.tsx`; `LiveTranscriptionApp.tsx` (sample).
- **LIVE-TRANSCRIPTION-FR-20** Partial. The microphone works only in a secure (https) address, as the browser requires.
  - Acceptance: over plain http on a non-local address, **The browser only allows the microphone on a secure (https) address. Open this app over https.** shows.
  - Source: `hooks/use-live-recorder.ts`.
  - Why Partial: the code path was read; it was not run.

## Non-functional

- **LIVE-TRANSCRIPTION-NFR-01** Built. Touch targets are 44px on phones; **Record** and **Stop** are 44px below `lg`.
  - Acceptance: controls carry `h-11` below `lg`.
  - Source: `LiveTranscriptionApp.tsx`; `webui/src/app/(authenticated)/general/layout.tsx`.
- **LIVE-TRANSCRIPTION-NFR-02** Built. Language: the interface text is English; the notes are written in the transcript's language.
  - Acceptance: the notes instructions ask for the transcript's language.
  - Source: `actions/sessions.ts` (`NOTES_INSTRUCTIONS`).
- **LIVE-TRANSCRIPTION-NFR-03** Built. Timeouts: a segment upload stops after 120 seconds.
  - Acceptance: the upload request is cut after 120 seconds and retried under the rule in FR-13.
  - Source: `lib/upload-queue.ts` (`REQUEST_TIMEOUT_MS`).
- **LIVE-TRANSCRIPTION-NFR-04** Built. Upload size: 10 MB per segment.
  - Acceptance: see FR-17.
  - Source: `app/api/live-transcription/segments/route.ts`.
- **LIVE-TRANSCRIPTION-NFR-05** Unknown. Retention of audio and transcripts by the person's transcription service and AI model provider is set by those providers. No period is stated in the app.
  - Acceptance: written statements from the providers and the person's own retention choice. Not checked here.
  - Source: none in the repository.
