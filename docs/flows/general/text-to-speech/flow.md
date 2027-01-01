# Text to Speech: flow

## Steps

1. **Open the page** at `/general/text-to-speech`.
   - The last chosen voice and speed come back from this browser.
   - The **Recent** list loads from the account. While it loads, **Loading…** shows.
   - With nothing typed, the box shows **Nothing typed yet. Start with a sample, or type your own text.** and two sample buttons.
2. **Type or paste text** in **Text to speak** (placeholder **Type or paste text, for example: Good morning. Your meeting starts at ten.**). Or press a sample (**Morning note** or **Short passage**).
   - The counter shows `<n> / 4000`. Over 4,000 characters it reads **remove <n> characters** and **Read aloud** is disabled.
3. **Choose a voice and speed** (optional): **Voice** (**System default**, or a voice from the browser, with its language and **· online** for network voices) and **Speed** (**0.75×**, **1×**, **1.25×**, **1.5×**, **2×**).
4. **Read aloud:** press **Read aloud**, or Ctrl+Enter (Cmd+Enter on a Mac) in the text box.
   - The status line reads **Speaking part <n> of <total> · about <time> left (estimate)**.
   - The **Following along** list shows the passages; the one being read is highlighted.
   - The reading is also saved to **Recent** (in the background).
   - Branch: empty text shows **Type some text to read aloud.**; text with no words shows **There are no words to read in this text.**
   - Branch: the browser cannot speak: **Read-aloud is not supported in this browser.** and the button is disabled.
5. **Pause, resume, stop, or jump:**
   - **Pause** stops the voice and keeps the place. **Resume** continues from the same passage.
   - **Stop** ends the reading. The next **Read aloud** starts from the beginning.
   - Tap a passage in **Following along** to start there.
   - Changing the voice or speed while speaking restarts the reading from the current passage with the new setting.
6. **Replay from Recent:** press the speaker button on a recent entry (its name is **Read again: <first 60 characters>**). The entry moves to the top, and its text is read again.
7. **Clear:** **Clear recent speech** asks for a second press (**Tap again**) within four seconds, then clears the whole history. **Clear text** empties the box.

## Page: Text to Speech

### Identity

- Route: `/general/text-to-speech`.
- Source: `webui/src/app/(authenticated)/general/text-to-speech/page.tsx` (server component; renders the client page).
- Route group: `(authenticated)`. The real URL is `/general/text-to-speech`.
- Component: `webui/src/features/utilities/text-to-speech/components/TextToSpeechPage.tsx` (client).

### Purpose

Read typed or pasted text aloud with the browser's voices, and keep the last readings to replay.

### Layout regions

1. Header: the title (with an icon) and the one-line description.
2. Text card: the notice (if unsupported), the text box with its counter and samples, the voice and speed selects, the voice note, the error alert, the status line, the **Following along** list, and the sticky control bar (**Pause** / **Resume** / **Read aloud**, **Stop**, **Clear text**).
3. Recent card: the title **Recent**, the clear control, the note, the error alert, and the list of entries.

### On-screen text

Header (`TextToSpeechPage.tsx`):

- Title **Text to Speech**.
- Description **Listen instead of reading: paste an article, note or draft and hear it in your device's voice.**

Unsupported notice: **Read-aloud is not supported in this browser. Try Chrome, Edge, or Safari.**

Text box:

- Label **Text to speak**. Placeholder **Type or paste text, for example: Good morning. Your meeting starts at ten.**
- Counter `<n> / 4000`; over the limit **· remove <n> characters**; on wider screens **· Ctrl+Enter reads aloud**.
- Empty hint **Nothing typed yet. Start with a sample, or type your own text.** Samples **Morning note**, **Short passage**.

Controls:

- Labels **Voice** and **Speed**. Voice default **System default**. Voice options show the voice name, its language in brackets, and **· online** for a network voice.
- Speed options **0.75×**, **1×**, **1.25×**, **1.5×**, **2×**.
- Voice note **Voices marked online send your text to that voice's provider.**

Status and follow list:

- Status line **Speaking part <n> of <total> · about <time> left (estimate)** or **Paused at part <n> of <total> · about <time> left (estimate)**. Times read as **<n> s** or **<n> min <n> s**.
- Heading **Following along**. Hint **Tap a passage to start there. The highlighted one is being read.**

Buttons: **Pause**, **Resume**, **Read aloud**, **Stop**, **Clear text**.

Recent card:

- Title **Recent**. Clear control: label **Clear recent speech**, or **Tap again to clear recent speech** while confirming; visible text **Tap again** when confirming.
- Note **Saved to your account: the text and voice name of your last 30 readings. Clear them at any time.**
- Error retry **Try again**. Loading **Loading…**.
- Empty **Nothing read yet. Paste a sentence and press Read aloud; it is kept here to replay.**
- Entry line: the text (up to three lines), then the voice name (or **System default**) and the local date and time.
- Replay control label **Read again: <first 60 characters of the text>**.

Errors and messages:

- **Type some text to read aloud.**; **Keep the text under 4000 characters.**; **There are no words to read in this text.**
- **Read-aloud is not supported in this browser.**; **The browser could not read this text aloud. Try another voice.**
- **Speech could not be saved to history.** (toast); **History could not be cleared.** (toast).
- **Recent speech could not be loaded.** (alert, with **Try again**); **Recent speech could not be loaded. Check your connection.** (when the request itself fails).

### States

- **Empty:** the sample prompt in the text box, and **Nothing read yet.** in **Recent**.
- **Loading:** the status line during speech; **Loading…** in **Recent** while the list loads. The text stays in the box.
- **Error:** an alert under the controls for a reading problem (the text is kept). A history load failure shows in **Recent** with **Try again**.
- **Success:** **Speaking part <n> of <total>**, the **Following along** list, and the new entry at the top of **Recent**.
- **Unsupported browser:** the notice, and **Read aloud** disabled.

### Actions

- **Read aloud / Ctrl+Enter:** starts reading from the beginning and saves the reading to **Recent**. No confirm.
- **Pause / Resume:** stops or continues the voice. No confirm.
- **Stop:** ends the reading. No confirm.
- **Following-along passage:** starts reading at that passage.
- **Voice / Speed change:** saved in this browser; applies at once if speaking.
- **Read again (Recent):** reads the saved text again and saves it to the top of the list.
- **Clear recent speech:** removes the whole history after a second press (four-second window). Destructive; the two-press rule is the confirm.
- **Clear text:** empties the text box. No confirm (the text is not saved).

### Data on this page

See `data.md`.
