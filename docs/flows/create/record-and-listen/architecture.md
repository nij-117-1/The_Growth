# Record and listen: architecture

## Parts

- **Page (server component)**: `webui/src/app/(authenticated)/create/studio/recorder/page.tsx`. Reads the person's saved studio results and username on the server, then renders the frame and the recorder. Page title: "Record and listen | Studio".
- **Frame**: `webui/src/features/gym/studio/components/ToolFrame.tsx` (standard width). Draws the back link "← Music", the heading, and the blurb.
- **Recorder (client component)**: `webui/src/features/gym/studio/components/Recorder.tsx`. Holds the list of takes, the recording state, the timer, the level bar, the quiet warning, the messages, and the delete confirmation. It has four parts: the record card, the starting-note card, the compare card (when two or more takes exist), and the list of takes.
- **Takes store (browser only)**: `webui/src/features/gym/studio/lib/takes.ts`. Reads, saves, and deletes takes in the browser's database named "studio-takes" (store "takes"). It filters by owner, keeps the list oldest first, and limits the count to `MAX_TAKES` (20).
- **Microphone level**: `webui/src/features/gym/studio/lib/recorder-meter.ts` (`inputLevel`, `formatElapsed`, `silentSoFar`), and `Recorder.tsx` (`startMeter`) which reads the microphone through an audio analyser each frame.
- **Audio format choice**: `webui/src/features/voice/lib/audio.ts` (`preferredRecordingType`). Picks the first recording format the browser supports from a short list.
- **Starting note tones**: `webui/src/features/gym/studio/components/audio.ts` (`useAudio`, `tone`), and `webui/src/features/gym/studio/lib/music.ts` (`midiToFrequency`, `noteName`).
- **Result hook**: `webui/src/features/gym/studio/components/results.tsx`. `useResults` adds each take's result on screen at once and sets a flag if saving fails.
- **Read helper (server only)**: `readStudioResults` in `webui/src/features/gym/studio/data.ts`. Returns the username, the results, and today's date.
- **Save action (server)**: `logStudioAction` in `webui/src/features/gym/studio/actions.ts`. Receives only the activity name and two numbers.
- **Stores on the server**: the practice log (`webui/src/features/gym/practice/lib/store.ts`), and the session record and activity log (`webui/src/features/gym/progress/lib/store.ts`, then `webui/src/features/activity-log/lib/store.ts`), on the per-user file store.

## Server and browser split

- **Server**: renders the page; supplies the username and results; saves one small practice result when a take ends. The server never receives audio.
- **Browser**: asks for the microphone, records, shows the level, keeps the takes in its own database, plays them back, and deletes them.
- **Why it matters**: the audio lives only in the browser's database. Clearing the browser's data removes it. The server keeps only a count-style result.
- **Owner**: the username comes from the server and is stored beside each take in the browser, so a take is shown only to the person it belongs to on that browser.

## Request path

```text
Open /create/studio/recorder
  Page (server) → readStudioResults() → validateIdentity() → username + readPracticeLog(username)
  Page → Recorder (browser) with owner = username, rows, today
  Recorder → listTakes(owner) from the browser database → shows the takes

Press Record (browser)
  Recorder → getUserMedia (microphone, with echo cancellation, noise suppression, and auto gain off)
  Recorder → MediaRecorder collects audio in memory
  Recorder → startMeter() → level bar, elapsed time, quiet check after 5 seconds
  Stop, or 180 seconds → MediaRecorder stops
    → take = {id, owner, at, blob} built in memory
    → results.save({activity: "record", correct: 0, total: 0}) → logStudioAction (server action)
        → validateIdentity() → schema check → logPractice → practice-log file; recordSession → activity-log file
    → saveTake(take) → browser database
    → notice "Saved in this browser. Listen back below."
```

## Connections to other apps

- **Music studio**: the back link goes to the Music studio page, which lists this tool and its "Sing or play" step. See [Craft Studios](../craft-studios/README.md).
- **Music plan**: the "Sing or play" step counts as done for the day when a "record" practice result exists for today (`webui/src/features/gym/studio/lib/ladder.ts`, `todaySteps`).
- **Ear trainer, Rhythm trainer, Metronome, Chord and tune player**: the other Music tools. See [Ear trainer](../ear-trainer/README.md), [Rhythm trainer](../rhythm-trainer/README.md), [Metronome](../metronome/README.md), and [Chord and tune player](../chord-and-tune-player/README.md).
- **Practice Log**: reads the same practice log file. The Practice Log app (organise category) is not documented in this folder yet.
- **Voice features**: the recording format helper lives in the shared voice folder, which other features also use. Those features are not documented here.

## AI and external calls

- **AI model**: none. No transcription, scoring, or feedback is made on the take.
- **External services**: none. The microphone is read by the browser; the tones are made by Web Audio.
- **User data sent**: the save action receives only the activity name `record` and the numbers 0 and 0. No audio, no file, and no take identifier is sent.
- **Data kept in the browser**: each take's audio, its identifier, the time it was made, and the owner's username, in the browser's database.
- **Failure the person sees**:
  - Microphone refused: "Microphone access was blocked. Allow it in the browser and try again."
  - No microphone: "Could not start the microphone. Check that one is connected."
  - No secure address or no recording support: "This browser cannot record here. Recording needs a secure (https) address."
  - Take could not be kept: "This recording could not be kept. It will be gone when you leave the page."
  - Saved takes could not be opened: "Saved recordings could not be opened in this browser. New ones last until you leave the page."
  - Save of the practice result failed: "Today’s practice was not counted."
- **eu-compliance-review applies**: voice recordings are personal data held on the device, and the practice result is linked to the signed-in person. Retention and the browser-only storage need a review.
