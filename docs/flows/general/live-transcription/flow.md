# Live Transcription: flow

## Steps

1. **Open the page** at `/general/live-transcription`.
   - If transcription is not set up in AI Settings, the setup hint shows and **Record** is blocked.
   - With no sessions, the empty state **Start your first recording** shows, with a sample.
   - With sessions, the most recently changed one is selected.
2. **Start a recording:** press **Record**.
   - If no session is selected, a new session is created, named **Session <date and time>** (for example `Session 1 Jan 2027, 09:00`, formatted for the en-GB locale).
   - The browser asks for microphone access (the hint **If the browser asks, allow microphone access.** shows). The status reads **Starting microphone** until it starts.
   - Branch: another tab already records: **Another tab is already recording. Stop it there first.** shows and nothing starts.
   - Branch: the microphone is blocked or missing: the text from `mic-error.ts` shows (for example **No microphone was found. Connect one and press Record again.**).
3. **Talk.** After each pause, the words appear in the **Live transcript** (the panel is labelled **Listening. Text appears after each pause.** while recording). The red microphone beside the session name shows it is recording.
   - Branch: a clip that fails to send shows in **N audio clip(s)** as **N not saved yet**, with **Retry**, **Download audio** and **Discard**.
4. **Stop:** press **Stop**. The last words are sent (the status reads **Saving last words**).
   - The toast reads **Recording stopped and saved. Generate notes when you are ready.**, or **Recording stopped. Some audio is not saved yet.** when a clip is waiting.
5. **Generate notes** (optional): press **Generate notes** (or **Regenerate notes** if notes exist). The button is disabled while recording.
   - Branch: no speech yet: **Notes are generated from the transcript. Record some speech first.**
   - Branch: still recording: **Stop recording and wait for the last words to generate notes.**
   - Branch: failure: an alert with the message.
   - Success: the toast **Notes ready.** and the notes (summary, **Key points**, **Action items**, **Open questions**), marked **AI-generated**.
6. **Use the transcript:** **Copy** (toast **Transcript copied.**) or **Download** (a `<session title>.md` file).
7. **Manage sessions:**
   - **New session** makes an empty session and selects it. **Create a session** in the empty recording panel does the same.
   - Select another session from the list (not allowed while recording).
   - Rename: type in **Session name** (press Enter to save, Escape to cancel).
   - Delete: the trash control beside a session (**Delete <title>**) asks the browser to confirm, then removes the session.

## Page: Live Transcription

### Identity

- Route: `/general/live-transcription`.
- Source: `webui/src/app/(authenticated)/general/live-transcription/page.tsx` (dynamic server component; loads sessions and the speech settings).
- Route group: `(authenticated)`. The real URL is `/general/live-transcription`.
- Component: `webui/src/features/utilities/live-transcription/components/LiveTranscriptionApp.tsx` (client).

### Purpose

Record speech, see it as text after each pause, and turn the session into notes.

### Layout regions

1. Page header: an icon, the title **Live Transcription**, and the description.
2. Sessions column (left on desktop; a toggle row on phones): **New session** and the session list (**Sessions**).
3. Session card: the session name, the **Record** / **Stop** control, the recording hint, the transcript panel, and the notes panel.
4. Unsent-clips alert (shown when audio is waiting).
5. Empty states: the first-recording card, and the sample.

### On-screen text

Header (`page.tsx`, `PageHeader`):

- Title **Live Transcription**.
- Description **Record a lecture, meeting or your own thinking. Read it as it arrives, then turn it into notes.**

Setup hint (`page.tsx`), shown when transcription is not set up:

- **Transcription needs a base URL, model and API key. Set them in AI Settings.**
- Other setup messages (from the speech settings): **<label> needs a base URL. Set it in AI Settings.**, **<label> needs an API key. Set it in AI Settings or add a model profile.**, **<label> needs a model name. Set it in AI Settings.**

Sessions column (`LiveTranscriptionApp.tsx`, `SessionList.tsx`):

- Button **New session**.
- Empty list text **Your recordings are saved here, one per session.**
- List aria-label **Sessions**. Delete control aria-label **Delete <title>**. A microphone icon (aria-label **Recording**) marks the session being recorded.

Session card:

- Heading **Live transcript**.
- Name field aria-label **Session name**.
- Record control **Record** (blocked with aria-disabled and a hint). Stop control **Stop**.
- Record blocked hints: **Record is off until transcription is set up in AI Settings.**, **Another session is recording. Stop it first.**, **Loading your sessions. Record will be ready in a moment.**
- Inline link **Want to name it first?** with **Create a session**.
- Status line **If the browser asks, allow microphone access.**
- Status words **Starting microphone** and **Saving last words**.

Empty recording card:

- Heading **Start your first recording**.
- Text **Press Record. A session is made for you, and your words appear after each pause. Stop when you are done, then generate notes.**

Sample (`LiveTranscriptionApp.tsx`, `ExampleSession`):

- Label **Example, not your data**.
- Sample lines: **“Today we are covering three things.”** (00:00) and **“First, the budget for the summer trip.”** (00:21).
- Notes line **Notes** with **AI-generated**, and **Key points: summer budget, travel dates, who books the hotel.**

Transcript panel (`TranscriptPanel.tsx`):

- Heading **Live transcript**; region aria-label **Transcript**.
- Status **Listening. Text appears after each pause.** or **Not recording.**
- Buttons **Copy** and **Download**. Toasts **Transcript copied.** and **Could not copy. Select the text and copy it by hand.**

Notes panel (`NotesPanel.tsx`):

- Heading **Notes**; label **AI-generated**.
- Buttons **Generate notes**, **Regenerate notes**.
- Hints: **Stop recording and wait for the last words to generate notes.**, **Generate notes when you are done. They cover the summary, key points, action items and open questions.**, **Notes are generated from the transcript. Record some speech first.**
- Section titles **Key points**, **Action items**, **Open questions**.
- Toast **Notes ready.**; fallback error **Could not reach the app server.**

Unsent clips (`UnsentClips.tsx`, alert):

- Heading **<n> audio clip(s) not saved yet** (the count line reads `1 audio clip` or `N audio clips`).
- Text: the last error, then **The audio is held in this tab only, so retry or download it before you close or reload the page.**
- Buttons **Retry**, **Download audio**, **Discard**.
- Confirm (browser): **Discard <n> audio clip(s) that were not transcribed? This cannot be undone.**

Session actions and messages:

- Delete confirm (browser): **Delete "<title>" and its transcript and notes?** and, when audio is waiting, **Its unsaved audio is discarded too.**, then **This cannot be undone.**
- Toasts: **Session deleted.**; **Set up transcription in AI Settings first.**
- Dismiss control for messages: aria-label **Dismiss message**.
- Server messages: **Give the session a name up to 120 characters.**; **This session no longer exists.**; **There is no speech in this session yet.**; **Sign in again to continue.**; **Could not reach the app server. Check your connection.**; **You have 200 sessions, the most that can be kept. Delete one you no longer need first.**
- Segment route: **No speech detected in this segment.**; **The segment is too large.**
- Notes failure prefix: **Could not generate notes.** (fallback when no reason is given).

Microphone messages (`lib/mic-error.ts`, `lib/record-hint.ts`, `hooks/use-live-recorder.ts`):

- **Microphone access is blocked. Allow it from the icon in the browser's address bar (and in your system's privacy settings), then press Record again.**
- **No microphone was found. Connect one and press Record again.**
- **The microphone could not be opened. Another app may be using it. Close that app and try again.**
- **Could not start the microphone. Reload the page and try again.**
- **The microphone stopped working, so recording ended. What was heard is being saved.**
- **This browser cannot record audio. Use a current version of Chrome, Edge, Firefox or Safari.**
- **Another tab is already recording. Stop it there first.**

### States

- **Empty:** the first-recording card and the sample. Nothing is sent until **Record** is pressed.
- **Loading:** **Starting microphone** while the microphone opens; **Saving last words** while the last clip is sent. **Loading your sessions.** blocks **Record** until the list has loaded.
- **Error:** microphone errors and setup hints appear in the session card (dismissible). Failed clips stay in the unsent alert. Notes errors appear in an alert in the notes panel. Typed names are kept on a failed rename.
- **Success:** the live transcript and the notes. The toast confirms the save.

### Actions

- **Record / Stop:** starts or ends a recording. No confirm.
- **New session / Create a session:** creates an empty session. No confirm.
- **Generate notes / Regenerate notes:** one AI request. Replaces the notes shown.
- **Copy / Download:** copies or saves the transcript. No confirm.
- **Retry / Download audio / Discard:** retry sending the failed clips; save them to the device; or discard them (asks the browser to confirm).
- **Rename (Session name):** saves on Enter; cancels on Escape.
- **Delete:** removes the session after a browser confirmation that names it.

### Data on this page

See `data.md`.
