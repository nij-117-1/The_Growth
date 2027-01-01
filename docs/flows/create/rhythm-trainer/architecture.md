# Rhythm trainer: architecture

## Parts

- **Page (server component)**: `webui/src/app/(authenticated)/create/studio/rhythm-trainer/page.tsx`. Reads the optional `level` from the address, reads the person's saved studio results on the server, and renders the frame and the trainer. Page title: "Rhythm trainer | Studio".
- **Frame**: `webui/src/features/gym/studio/components/ToolFrame.tsx` (standard width). Draws the back link "← Music", the heading, and the blurb.
- **Trainer (client component)**: `webui/src/features/gym/studio/components/RhythmTrainer.tsx`. Holds the level, speed, pattern, phase (idle, listen, tap), the tap list, the result, the shown or hidden pattern, and the three parts of the screen: the step strip, the rhythm card (grid, pad, actions), and the recent-scores card.
- **Audio**: `webui/src/features/gym/studio/components/audio.ts`. `useAudio` makes one Web Audio context per tool. `tone` plays one short tone. The trainer keeps its own list of scheduled oscillators so it can stop them.
- **Choices control**: `webui/src/features/gym/studio/components/Choices.tsx`, used for Level and Speed.
- **Result hook**: `webui/src/features/gym/studio/components/results.tsx`. `useResults` adds each scored try to the on-screen list at once and sets a flag if the save fails.
- **Pure rules**:
  - `webui/src/features/gym/studio/lib/rhythm.ts`: the fifteen patterns (`PATTERNS`), the sixteenth-slot timing (`slotSeconds`, `barSeconds`, `onsetTimes`), the hit window (`hitWindow`), matching (`matchTaps`), scoring (`scoreTaps`), and the pattern wording (`describePattern`).
  - `webui/src/features/gym/studio/lib/rhythm-feedback.ts`: the grid marks (`slotMarks`), the recent scores (`recentScores`), and the next level suggestion (`suggestNext`).
  - `webui/src/features/gym/studio/lib/results.ts`: `rowsFor`, `weekTrend`.
- **Read helper (server only)**: `readStudioResults` in `webui/src/features/gym/studio/data.ts`.
- **Save action (server)**: `logStudioAction` in `webui/src/features/gym/studio/actions.ts`.
- **Stores**: the practice log (`webui/src/features/gym/practice/lib/store.ts`), and the session record and activity log (`webui/src/features/gym/progress/lib/store.ts`, then `webui/src/features/activity-log/lib/store.ts`), on the per-user file store.

## Server and browser split

- **Server**: the page read, the identity check, the level from the address, the save action, and file writes.
- **Browser**: playing the count-in and pattern, recording the taps with the audio clock, matching the taps to the claps, scoring, and drawing the grid. The score is worked out in the browser and sent to the server as a number.
- **Why the audio clock matters**: taps are timed against the audio context's clock, minus the device's output delay, so the timing follows what the person hears.
- **Why it matters for the record**: the server accepts any whole number from 0 to 1000 for the score, as long as it is not more than the total. It does not recompute the score from the taps, so a changed browser could save a different score. The stored result is a practice record, not a graded test.

## Request path

```text
Open /create/studio/rhythm-trainer?level=<Easy|Medium|Hard>
  Page (server) → reads level → readStudioResults() → validateIdentity() → readPracticeLog(username)
  Page → RhythmTrainer (browser) with level, rows, today

Tap it back (browser)
  RhythmTrainer → schedules 4 count-in clicks, then soft beat clicks
  Pad presses → taps recorded against the audio clock (output delay removed)
  At the end of the bar → scoreTaps(claps, taps) → score, hits, missed, extra, offset
    → if at least one tap: results.save({activity: "rhythm.<level>", correct: score, total: 100})
      → logStudioAction (server action) → validateIdentity() → schema check
      → logPractice → practice-log file; recordSession → activity-log file
```

## Connections to other apps

- **Music studio**: the page's back link goes to the Music studio page. The Music page's "Today, about 10 minutes" card reads the same rhythm results to show today's rounds. See [Craft Studios](../craft-studios/README.md).
- **Ear trainer, Metronome, Chord and tune player, Record and listen**: the other Music tools. See [Ear trainer](../ear-trainer/README.md), [Metronome](../metronome/README.md), [Record and listen](../record-and-listen/README.md).
- **Practice Log**: reads the same practice log file. The Practice Log app (organise category) is not documented in this folder yet.
- **Activity log**: one entry for each scored try. The activity log is not documented as an app here; its code is in `webui/src/features/activity-log/`.

## AI and external calls

- **AI model**: none. Patterns and scores come from rules in the browser.
- **External services**: none. Clicks and claps come from the browser's Web Audio API.
- **User data sent**: the save action receives the activity name (the level), the score out of 100, and the total (100). No taps, timings, or audio are sent.
- **Failure the person sees**: the score stays on screen; "Your last result was not saved. You can keep practising." appears under the recent scores.
- **If the browser has no Web Audio**: "This browser cannot play sound." appears and no try starts.
- **eu-compliance-review applies**: the saved scores are personal data linked to the signed-in person.
