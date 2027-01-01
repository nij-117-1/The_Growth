# Text to Speech: requirements

Status key: Built (code does it and the check was read), Partial, Not built, Unknown.

## Functional

- **TEXT-TO-SPEECH-FR-01** Built. A person can type or paste text and hear it read aloud with a browser voice.
  - Acceptance: with text in the box, **Read aloud** starts speech and the status line reads **Speaking part 1 of <total> · about <time> left (estimate)**.
  - Source: `webui/src/features/utilities/text-to-speech/components/TextToSpeechPage.tsx` (`read`, `play`); `lib/browser-speech.ts` (`speakText`).
- **TEXT-TO-SPEECH-FR-02** Built. Each reading started in the browser is saved to the person's speech history.
  - Acceptance: after **Read aloud**, the **Recent** list shows the text at the top with the voice name and the time.
  - Source: `TextToSpeechPage.tsx` (`read`, `recordSpeech`); `actions.ts` (`recordSpeech`); `lib/history.ts` (`makeEntry`, `addEntry`).
- **TEXT-TO-SPEECH-FR-03** Built. The history holds the last 30 readings; the oldest is dropped.
  - Acceptance: after 31 different readings, the list shows 30 entries.
  - Source: `lib/history.ts` (`HISTORY_LIMIT = 30`).
- **TEXT-TO-SPEECH-FR-04** Built. A repeated reading (same text and voice) moves to the top and is not listed twice.
  - Acceptance: reading the same text with the same voice leaves one entry at the top.
  - Source: `lib/history.ts` (`addEntry`).
- **TEXT-TO-SPEECH-FR-05** Built. Text is limited to 4,000 characters; over the limit the read button is disabled and the counter shows **remove <n> characters**.
  - Acceptance: 4,001 characters disables **Read aloud**; the counter shows the count.
  - Source: `lib/history.ts` (`MAX_SPEECH_CHARS`); `TextToSpeechPage.tsx` (`tooLong`).
- **TEXT-TO-SPEECH-FR-06** Built. Empty text and text with no words are refused with a message.
  - Acceptance: **Type some text to read aloud.** for empty text; **There are no words to read in this text.** for text with no words.
  - Source: `lib/history.ts` (`validateSpeechText`); `TextToSpeechPage.tsx` (`read`).
- **TEXT-TO-SPEECH-FR-07** Built. The person can pause, resume and stop a reading, and resume from the same passage.
  - Acceptance: **Pause** shows **Resume**; **Resume** continues from the same passage; **Stop** returns the controls to **Read aloud**.
  - Source: `TextToSpeechPage.tsx` (`pause`, `resume`, `stop`).
- **TEXT-TO-SPEECH-FR-08** Built. A passage can be tapped to start the reading there.
  - Acceptance: tapping a passage in **Following along** reads from that passage; the passage gets `aria-current`.
  - Source: `TextToSpeechPage.tsx` (`Following along` list); `lib/parts.ts` (`toSpeechParts`).
- **TEXT-TO-SPEECH-FR-09** Built. Changing the voice or speed while speaking restarts from the current passage with the new setting.
  - Acceptance: changing **Speed** during speech continues at the new speed.
  - Source: `TextToSpeechPage.tsx` (`changeVoice`, `changeRate`).
- **TEXT-TO-SPEECH-FR-10** Built. The voice and speed choice are remembered in this browser.
  - Acceptance: after a reload, the chosen voice and speed are selected again.
  - Source: `TextToSpeechPage.tsx` (`usePersistedState` keys `tools.text-to-speech.voice.v1`, `tools.text-to-speech.rate.v1`).
- **TEXT-TO-SPEECH-FR-11** Built. A saved voice this device no longer has falls back to **System default**.
  - Acceptance: a missing voice shows **System default** in the select.
  - Source: `TextToSpeechPage.tsx` (`chosen`, `voiceValue`).
- **TEXT-TO-SPEECH-FR-12** Built. Ctrl+Enter (Cmd+Enter) reads aloud from the text box.
  - Acceptance: with text in the box, Ctrl+Enter starts reading; while speaking it does nothing.
  - Source: `TextToSpeechPage.tsx` (`onKeyDown`).
- **TEXT-TO-SPEECH-FR-13** Built. A past reading can be read again from **Recent**.
  - Acceptance: pressing **Read again: <text>** reads that text and moves its entry to the top.
  - Source: `TextToSpeechPage.tsx` (history list, `read(entry.text)`).
- **TEXT-TO-SPEECH-FR-14** Built. The whole history can be cleared after a second press.
  - Acceptance: the first press shows **Tap again**; the second press empties the list; without a second press within four seconds, the confirm resets.
  - Source: `TextToSpeechPage.tsx` (`clearHistory`, `confirmClear`); `actions.ts` (`clearSpeechHistory`).
- **TEXT-TO-SPEECH-FR-15** Built. The history is private to the signed-in person.
  - Acceptance: every history action reads the identity on the server (`getCurrentIdentity`) and uses that username for the file.
  - Source: `actions.ts`; `lib/store.ts`.
- **TEXT-TO-SPEECH-FR-16** Built. A history save failure does not stop the reading; the person sees a message.
  - Acceptance: with the save failing, speech still plays and the toast **Speech could not be saved to history.** shows.
  - Source: `TextToSpeechPage.tsx` (`read`, the `startTransition` block).
- **TEXT-TO-SPEECH-FR-17** Built. When the browser cannot read aloud, the page says so and disables **Read aloud**.
  - Acceptance: in an unsupported browser the notice **Read-aloud is not supported in this browser. Try Chrome, Edge, or Safari.** shows and **Read aloud** is disabled.
  - Source: `TextToSpeechPage.tsx` (`supported`); `lib/browser-speech.ts` (`isSpeechOutputSupported`).
- **TEXT-TO-SPEECH-FR-18** Built. Voices marked **online** are labelled, with the warning that text goes to the voice's provider.
  - Acceptance: an online voice shows **· online** in the list; the note **Voices marked online send your text to that voice's provider.** is shown.
  - Source: `TextToSpeechPage.tsx` (voice items, voice note).
- **TEXT-TO-SPEECH-FR-19** Built. The history keeps only the text and the voice name; no audio is stored.
  - Acceptance: the saved entry has `id`, `text`, `voice` and `createdAt` only.
  - Source: `lib/history.ts` (`SpeechEntry`); the note **Saved to your account: the text and voice name of your last 30 readings.**
- **TEXT-TO-SPEECH-FR-20** Partial. Reading aloud needs the browser's speech engine and at least one voice.
  - Acceptance: on a device with no voices, the browser reads with its default or reports an error such as **The browser could not read this text aloud. Try another voice.**
  - Source: `lib/browser-speech.ts`.
  - Why Partial: the path was read from code; it was not run on a device without voices.
- **TEXT-TO-SPEECH-FR-21** Built. The app does not call an AI model.
  - Acceptance: no model call appears in the app's files.
  - Source: `webui/src/features/utilities/text-to-speech/actions.ts` (history only).

## Non-functional

- **TEXT-TO-SPEECH-NFR-01** Built. Touch targets are 44px up to `lg`; the text box is 16px on phones.
  - Acceptance: buttons carry `h-11` below `lg`; the text area is `text-base` below `md`.
  - Source: `TextToSpeechPage.tsx`; `webui/src/app/(authenticated)/general/layout.tsx`.
- **TEXT-TO-SPEECH-NFR-02** Built. Language: the interface text is English; voices are listed with their own language, and the voice list puts the browser's language first.
  - Acceptance: the list order puts voices whose language starts with the browser's language first.
  - Source: `TextToSpeechPage.tsx` (`sortedVoices`).
- **TEXT-TO-SPEECH-NFR-03** Built. Privacy: the history is limited to 30 entries; the text box is not saved.
  - Acceptance: the file holds at most 30 entries; a reload clears the text box.
  - Source: `lib/history.ts`; `TextToSpeechPage.tsx` (`useState("")`).
- **TEXT-TO-SPEECH-NFR-04** Unknown. No retention period is set for the history beyond the 30-entry limit; the person's clear control is the only removal.
  - Acceptance: an owner decision on retention. Not checked here.
  - Source: `lib/history.ts`; `actions.ts`.
