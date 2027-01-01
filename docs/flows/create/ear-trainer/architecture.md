# Ear trainer: architecture

## Parts

- **Page (server component)**: `webui/src/app/(authenticated)/create/studio/ear-trainer/page.tsx`. Reads the optional `mode` from the address, reads the person's saved studio results on the server, and renders the frame and the trainer. Page title: "Ear trainer | Studio".
- **Frame**: `webui/src/features/gym/studio/components/ToolFrame.tsx`, used in its wide form (`max-w-6xl`). Draws the back link "← Music", the heading, and the blurb.
- **Trainer (client component)**: `webui/src/features/gym/studio/components/EarTrainer.tsx`. Holds the mode, the round state (idle, round, done), the current question, the picked answer, the answers so far, the keyboard handling, and the three parts of the screen: question card, round result card, and the "This round" side panel.
- **Gap ruler**: `Gap` inside `EarTrainer.tsx`. Draws the 13-step ruler and the words after an answer.
- **Audio**: `webui/src/features/gym/studio/components/audio.ts`. `useAudio` creates one Web Audio context per tool on the first press and closes it when the page is left. `tone` plays one triangle-wave note with a short fade.
- **Choices control**: `webui/src/features/gym/studio/components/Choices.tsx`, used for the mode switch.
- **Result hook**: `webui/src/features/gym/studio/components/results.tsx`. `useResults` adds each answer to the on-screen list at once and sets a flag if the save fails. `ProgressNote` is not used here.
- **Pure rules**:
  - `webui/src/features/gym/studio/lib/music.ts`: the six modes (`EAR_MODES`), the hook tunes (`HOOKS`), the question maker (`makeQuestion`), note names and pitch (`noteName`, `midiToFrequency`).
  - `webui/src/features/gym/studio/lib/ear-round.ts`: `ROUND_SIZE`, `summariseRound`, `choiceForKey` (digit keys), `semitoneSpan` (the gap in semitones).
  - `webui/src/features/gym/studio/lib/results.ts`: `rowsFor`, `weakest` (the sounds missed most), `weekTrend` (this week and last week).
  - `webui/src/features/gym/studio/lib/ladder.ts`: `DAILY.earAnswers` (the round size, 10).
- **Read helper (server only)**: `readStudioResults` in `webui/src/features/gym/studio/data.ts`.
- **Save action (server)**: `logStudioAction` in `webui/src/features/gym/studio/actions.ts`.
- **Stores**: the practice log (`webui/src/features/gym/practice/lib/store.ts`), and the session record and activity log (`webui/src/features/gym/progress/lib/store.ts`, then `webui/src/features/activity-log/lib/store.ts`), on the per-user file store.

## Server and browser split

- **Server**: the page read, the identity check, the mode from the address, the save action, and file writes.
- **Browser**: choosing sounds, playing them, checking answers, keeping the round, and the keyboard. The answer is judged in the browser, and the result is then sent to the server to be saved.
- **Why it matters**: the correct answer is known in the browser, so it is not checked on the server. The server accepts any answer that is a whole number from 0 to 1000 with correct not more than total, so the judgement is not verified server-side.
- **Audio never leaves the browser**: no sound is recorded or sent. Only the answer result goes to the server.

## Request path

```text
Open /create/studio/ear-trainer?mode=<id>
  Page (server) → reads mode → readStudioResults() → validateIdentity() → readPracticeLog(username)
  Page → EarTrainer (browser) with mode, rows, today

Start a round (browser)
  EarTrainer → makeQuestion(mode, random, previous, weakest) → plays the sound (Web Audio)

Pick an answer (browser)
  EarTrainer → compares with question.answer → shows the result and gap
  EarTrainer → results.save({activity: "ear.<mode id>.<correct label>", correct: 1 or 0, total: 1})
    → logStudioAction (server action) → validateIdentity() → schema check
    → logPractice → practice-log file; recordSession → activity-log file
```

## Connections to other apps

- **Music studio**: the page's back link and "Back to the music plan" link go to the Music studio page. See [Craft Studios](../craft-studios/README.md) for the studio pages.
- **Music plan**: the four-week path on the Music studio page links to this tool with a mode in the address. The path's rules are in `webui/src/features/gym/studio/lib/ladder.ts`.
- **Rhythm trainer, Metronome, Chord and tune player, Record and listen**: the other Music tools. See [Rhythm trainer](../rhythm-trainer/README.md), [Metronome](../metronome/README.md), and [Record and listen](../record-and-listen/README.md).
- **Practice Log**: reads the same practice log file. The Practice Log app (organise category) is not documented in this folder yet.
- **Activity log**: one entry for each answer. The activity log is not documented as an app here; its code is in `webui/src/features/activity-log/`.

## AI and external calls

- **AI model**: none. Questions and judgements are made by rules in the browser.
- **External services**: none. Sounds come from the browser's Web Audio API.
- **User data sent**: the save action receives the activity name (mode and correct sound), the result (1 or 0), and the total (1). No audio is sent.
- **Failure the person sees**: the round continues; the side panel shows "Your last result was not saved. You can keep practising."
- **If the browser has no Web Audio**: the message "This browser cannot play sound." appears and no round can start.
- **eu-compliance-review applies**: the saved results are personal data linked to the signed-in person.
