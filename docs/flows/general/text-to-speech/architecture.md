# Text to Speech: architecture

## Parts

- **Page route** `webui/src/app/(authenticated)/general/text-to-speech/page.tsx`: a server component that sets the browser title and renders the client page. It loads no data itself.
- **TextToSpeechPage** `webui/src/features/utilities/text-to-speech/components/TextToSpeechPage.tsx` (client): the header, the text box, the voice and speed selects, the playback buttons, the status line, the **Following along** list, and the **Recent** card.
- **Browser speech** `.../lib/browser-speech.ts` (client): checks whether the browser can read text aloud, lists the voices, and reads a text passage by passage with the browser's speech engine. Handles pause positions and errors.
- **Passages** `.../lib/parts.ts` (pure): splits the text into passages of about 200 characters, and removes Markdown marks when the text looks like Markdown.
- **Follow** `.../lib/follow.ts` (pure): the sample texts (**Morning note**, **Short passage**), the time-left estimate (150 words per minute, divided by the speed), and the duration format.
- **History model** `.../lib/history.ts` (pure): the entry shape, the 30-entry limit, the 4,000-character text limit, the duplicate rule, and the checks on the text.
- **History store** `.../lib/store.ts` (server-only): reads, appends and replaces the person's history in one JSON file, with a locked append.
- **Server actions** `.../actions.ts` (Server Actions): `loadSpeechHistory`, `recordSpeech`, `clearSpeechHistory`. Each checks identity first.
- **Preferences** `usePersistedState` (`webui/src/features/learning/explainer/hooks/usePersistedState.ts`): saves the chosen voice and speed in this browser.
- **Shared voice text box** `VoiceTextarea` (`webui/src/features/voice`).
- **Tests:** `actions.test.ts`, `lib/browser-speech.test.ts`, `lib/follow.test.ts`, `lib/history.test.ts`, `lib/parts.test.ts`.

## Server and browser split

- **Browser:** the text box, the voice and speed choice, the reading itself (the browser's speech engine), the pause position, the follow list, and the estimate. Reading aloud does not touch the server.
- **Server:** only the history. Saving a reading, loading the list and clearing it are server actions.
- **Why it matters:** the read text is the same text that is stored in history. Saving happens at the same moment as reading, but it does not wait for the reading to finish, and a failed save does not stop the reading (a toast shows instead).

## Request paths

Reading aloud:

```
Read aloud (or Ctrl+Enter) → read(text) (browser)
  → validateSpeechText (not empty, at most 4,000 characters) and toSpeechParts (at least one word)
  → speakText(source, { voice, rate, from: 0 }) → browser speech engine, passage by passage
  → if speech output is supported: startTransition → recordSpeech({ text, voice: <voice name or "System default"> })
      → getCurrentIdentity → validateSpeechText → makeEntry (id, text, voice ≤ 200 chars, createdAt)
      → appendHistory (locked read-modify-write; same text and voice moves to the top; max 30)
      → returns the new list → the Recent card shows it
```

Loading history (on page open):

```
useEffect → loadSpeechHistory → getCurrentIdentity → loadHistory → normalizeHistory → list
```

Clearing history:

```
Clear recent speech → first press: label becomes "Tap again" (4 seconds to confirm)
  → second press: clearSpeechHistory → saveHistory(username, []) → empty list
```

## Connections to other apps

- None. The history is private to this app. The Text to Speech history is not read by any other app, and the app reads nothing from another app.
- The **Listen** control on other pages (for example under a Markdown preview) uses the shared speaker in `webui/src/features/voice/lib/speaker.ts`, not this module. It does not write to this history.

## AI and external calls

- **No AI model** is called by this app.
- **Browser voices:** the voices come from the browser and the operating system. A voice marked **online** is a network voice: the page says that the text is sent to that voice's provider. Local voices do not send text anywhere.
- **Server:** the history actions write the text and voice name to the person's data file. No outside service is called.
- **On failure:**
  - Browser cannot speak: **Read-aloud is not supported in this browser. Try Chrome, Edge, or Safari.** (and the read button is disabled).
  - The browser fails to read: **The browser could not read this text aloud. Try another voice.**
  - Saving to history fails: a toast **Speech could not be saved to history.** The reading is not affected.
  - Loading history fails: **Recent speech could not be loaded.** with **Try again**.
- **Personal data:** the text read aloud is stored in the person's history (up to 30 readings), and an online voice sends it to that voice's provider. eu-compliance-review applies.
