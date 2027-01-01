# Text to Speech

## Summary

Text to Speech reads typed or pasted text aloud, using the voices in the person's browser. The person can choose a voice and a speed, pause and resume, and stop. The text is read by the browser, not by a server.

Each reading is also saved to a **Recent** list, which the person can replay or clear. The list is kept on the server for the signed-in person, so it follows the account to any device. It stores the text and the name of the voice, for the last 30 readings.

## Where it is reached

- Navigation board: the General category, section **Tools**, as **Text to Speech** (`/general/text-to-speech`). Source: `webui/src/features/navigation/lib/app-categories.ts`.
- Every URL:
  - `/general/text-to-speech` (the only page of this app).
- Redirects from old addresses (`MOVED_ADDRESSES` in `webui/src/features/navigation/lib/app-categories.ts`):
  - `/tools/text-to-speech` goes to `/general/text-to-speech`.
  - `/utilities/text-to-speech` goes to `/general/text-to-speech`.
- The General category hub (`/general`) lists it.
- Page title metadata: **Text to Speech | Tools**. The on-page title is **Text to Speech**.

## Sub-apps, tabs, and modes

None. The page has no tabs. It has two cards: the text card (reading controls) and the **Recent** card (history). The text card also shows a **Following along** list of passages while reading.

## Access

- The page sits in the `(authenticated)` route group. The layout checks sign-in (`validateIdentity`) and account readiness (`requireAccountReady`).
- The history actions (`loadSpeechHistory`, `recordSpeech`, `clearSpeechHistory`) call `getCurrentIdentity` on the server. Each one reads or writes only the signed-in person's history. A sign-in redirect is passed on to the framework, not shown as an error.
- Reading aloud does not need the server. The voices come from the browser.

## Exits and outcomes

- **Read again:** replays a recent entry (it is recorded again, which moves it to the top of the list).
- **Clear recent speech:** clears the whole history after a second tap (**Tap again**).
- **Clear text:** empties the text box (disabled while speaking).
- **Leave the page:** the chosen voice and speed stay in this browser. The text box is cleared; the history stays on the server.
- **Outcomes:**
  - Speech plays, with a status line (**Speaking part <n> of <total>**) and an estimate of the time left.
  - A plain error under the text box, or in the alert (for example **The browser could not read this text aloud. Try another voice.**).
  - The **Recent** list, or **Nothing read yet.**

## Index

- `architecture.md`: parts, the browser-only reading path, the history path, and the external voices.
- `flow.md`: steps and the page specification.
- `design.md`: layout, patterns, colour roles, and interaction rules.
- `data.md`: the speech history record (fields, limits, example), and the browser settings.
- `requirements.md`: numbered requirements with status.
- Architecture of the whole webui: `../../../webui/architecture.md`.

## Open questions

- The reading itself was not run in a browser with real voices. The voice list and the online-voice warning come from the browser and were read from code.
- Voices marked **online** send the text to that voice's provider (the page says so). Which voices are online depends on the person's browser and system, and was not checked.
- Layout at phone widths (the sticky control bar and the list heights) was read from the classes only.
