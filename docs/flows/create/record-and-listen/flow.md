# Record and listen: flow

## Steps

1. **Open the tool.** Route `/create/studio/recorder`. The server page passes the person's name and results to the screen. The screen then loads this browser's saved takes. While they load, Record is disabled and the list says "Loading recordings…". See Page 1.
   - Branch: the saved takes cannot be opened. The message "Saved recordings could not be opened in this browser. New ones last until you leave the page." appears, and new takes work only until the page is left.
2. **Hear a starting note (optional).** Under "Starting note", press one of six notes: C3, E3, G3, C4, E4, or G4. The note plays for two seconds. Nothing is saved.
3. **Record.** Press "Record".
   - The button reads "Waiting for the microphone…" while the browser asks for permission.
   - Branch: permission refused. The message "Microphone access was blocked. Allow it in the browser and try again." appears, and the screen returns to its idle state.
   - Branch: no microphone. The message "Could not start the microphone. Check that one is connected." appears.
   - Branch: the browser cannot record here (for example, the page is not on a secure address). The message "This browser cannot record here. Recording needs a secure (https) address." appears.
4. **Sing or play.** While recording, the card shows the elapsed time "m:ss of 3:00", the level bar moves with the sound, and the status reads "Recording. It stops by itself after 3 minutes."
   - Branch: after five seconds with almost no sound, the status turns to the warning "No sound yet. Check that this is the microphone you are using, then sing or play closer to it." It returns to the normal line once sound is heard.
5. **Stop.** Press "Stop", or wait for the 3-minute limit.
   1. The take is kept in memory and added to the list at once, as the newest.
   2. One practice result is saved with the activity "record", 0 out of 0. It has no score and no sound.
   3. The take is written to this browser's database. On success the notice reads "Saved in this browser. Listen back below."
   4. Branch: the take cannot be written to the browser's database. The message "This recording could not be kept. It will be gone when you leave the page." appears, and the take stays on the list until the page is left.
6. **Listen.** Each take has its own audio control. The newest take is listed first, and the oldest is marked "· your first" once there are two or more.
7. **Compare (when two or more takes exist).** The compare card plays the first take and the latest take. They sit side by side from the medium breakpoint up, and one above the other on phones.
8. **Delete (optional).** Press "Delete" once, which changes it to "Delete the [date and time] recording?". Press that second button to delete. Moving focus away cancels the question.
   - Branch: the take cannot be removed from the browser's database. The message "That recording could not be deleted." appears.
9. **Full list.** At 20 takes, Record is disabled and the status reads "You have 20 recordings. Delete one to record again."

## Page 1: Record and listen

**Identity**

- **Route**: `/create/studio/recorder`.
- **Source files**: `webui/src/app/(authenticated)/create/studio/recorder/page.tsx` (server component). The recorder is `webui/src/features/gym/studio/components/Recorder.tsx` (client component).
- **Route group folder**: `(authenticated)`, not part of the URL.
- **Page title**: "Record and listen | Studio".

**Purpose**

- Let the person sing or play, hear it back, and compare a later take with the first, without sending the audio anywhere.

**Layout regions**

1. Back link: "← Music".
2. Heading and blurb.
3. Record card: the Record or Stop button, the elapsed time while recording, the level bar, and the status line.
4. Starting-note card: a heading, a line, and six note buttons.
5. Error and failure alerts, when one applies.
6. Compare card (two or more takes): two audio controls with captions.
7. Your recordings list: each take with its time, an audio control, and Delete; or the empty example.

**On-screen text**

- Header (`page.tsx`): "Record and listen"; blurb "Sing or play, then hear yourself. Nothing is uploaded."; back "← Music".
- Record card (`Recorder.tsx`, region "Record"):
  - Button: "Record" (idle), "Stop" (recording), "Waiting for the microphone…" (starting).
  - Elapsed time while recording: for example "0:12 of 3:00" (the limit is "3:00").
  - Status line (role status), one of:
    - "Recording. It stops by itself after 3 minutes." (recording)
    - "No sound yet. Check that this is the microphone you are using, then sing or play closer to it." (recording, quiet for five seconds)
    - "You have 20 recordings. Delete one to record again." (list full)
    - "Saved in this browser. Listen back below." (after a take is kept)
    - "Recordings stay in this browser. Clearing browser data removes them." (default)
- Starting-note card (region "Reference notes"):
  - Heading "Starting note"; line "Hear a note, then sing it back."
  - Buttons: "C3", "E3", "G3", "C4", "E4", "G4" (each with a play icon).
- Alerts (`role="alert"`):
  - "This browser cannot record here. Recording needs a secure (https) address."
  - "Microphone access was blocked. Allow it in the browser and try again."
  - "Could not start the microphone. Check that one is connected."
  - "This recording could not be kept. It will be gone when you leave the page."
  - "Saved recordings could not be opened in this browser. New ones last until you leave the page."
  - "That recording could not be deleted."
  - "This browser cannot play sound." (starting note with no sound support)
  - "Today’s practice was not counted." (the practice result could not be saved)
- Compare card (region "Compare"):
  - Heading "Compare"; line "Play your first take, then your latest. Listen for what has changed."
  - Captions: "First take · [date and time]" and "Latest · [date and time]".
- Recordings list (region "Your recordings"):
  - Heading "Your recordings".
  - While loading: "Loading recordings…".
  - Empty: "None yet. Try one line of a song. Your first take is worth keeping to compare later." and the example "Example: sing the first line of a song you know, or play a scale, then press Stop."
  - Each take: its date and time (for example with the oldest marked " · your first"); an audio control labelled "Recording from [date and time]"; Delete.
  - Delete confirmation: "Delete the [date and time] recording?"

**States**

- **Empty**: no takes yet. The list shows "None yet" with the example. Record works at once.
- **Loading**: the list shows "Loading recordings…" and Record is disabled until the saved takes are read.
- **Error (history)**: "Saved recordings could not be opened in this browser. New ones last until you leave the page." The takes list is empty and new takes work for this visit.
- **Error (microphone)**: the alert text for the cause. The screen returns to idle.
- **Recording**: the timer, the level bar, the status line, and the Stop button. Starting notes are disabled.
- **Quiet**: the status line turns to the destructive colour with the warning text.
- **Full**: Record is disabled, with the status line explaining how to free a place.
- **Success**: the notice "Saved in this browser. Listen back below.", and the new take at the top of the list.

**Actions**

- **Record**: asks for the microphone on first use, then starts a take. Nothing is saved until the take ends.
- **Stop**: ends the take, keeps it in this browser, and saves one practice result. Not confirmed; the take is kept, not removed.
- **Starting-note buttons** (C3 to G4): play a two-second tone. Disabled while recording. Nothing saved.
- **Play (audio control)**: plays a take. Nothing saved.
- **Delete**: first press asks "Delete the [date and time] recording?"; the second press deletes that take from this browser. Moving focus away cancels the question.
- **← Music**: leaves the tool. A take still recording is discarded (see Exits in `README.md`).

**Data on this page**

- The practice result and the activity entry are described in `data.md`. The takes are described there too, under browser-only storage.
