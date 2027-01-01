# Chord and tune player: architecture

## Parts

- **Page (server component)**: `webui/src/app/(authenticated)/create/studio/chord-player/page.tsx`. Renders the shared frame and the player. It reads no data. Page title: "Chord and tune player | Studio".
- **Frame**: `webui/src/features/gym/studio/components/ToolFrame.tsx` (standard width). Draws the back link "← Music", the heading "Chord and tune player", and the blurb "Type it, then hear it.".
- **Player (client component)**: `webui/src/features/gym/studio/components/ChordPlayer.tsx`. Holds the tab, the typed text for each tab, the speed, the repeat option, the playing state, the block that is sounding, the "Put back" copy, the error message, and the sound queue. Its parts are the playback card and the "Your music" card.
- **Audio**: `webui/src/features/gym/studio/components/audio.ts`. `useAudio` creates one Web Audio context on the first press. `tone` plays one oscillator with a fade; the player keeps the list of scheduled oscillators so it can stop them.
- **Choices control**: `webui/src/features/gym/studio/components/Choices.tsx`, used for the tab ("What you type"), the speed, and the blocks.
- **Parser**: `webui/src/features/gym/studio/lib/chords.ts`. `parseMusic` splits the text on spaces, commas, and bars, and turns each word into MIDI note numbers. It also holds `KEY_OF_C` (the chord buttons) and `MAX_ITEMS` (64).
- **Playback and labels**: `webui/src/features/gym/studio/lib/progression.ts`. `EXAMPLES` (the example lines), `soundLength` (seconds per block), `pitchNames` (the note names shown on a block).
- **Note numbers**: `webui/src/features/gym/studio/lib/music.ts`. `midiToFrequency` and `NOTE_NAMES`.

## Server and browser split

- **Server**: renders the page. No data is read or written.
- **Browser**: all of the work. The text is parsed and played in the browser, and nothing the person types is sent anywhere.
- **Why it matters**: the typed text and the sounds never leave the device, so the tool does not need to be reviewed for data sent to a server.

## Word rules

The parser reads each word in the typed text as follows.

- **Chord words (Chords tab)**: a letter from A to G, then an optional sharp (#, ♯) or flat (b, ♭), then one of these endings:
  - nothing (major)
  - m (minor)
  - 7 (dominant seventh)
  - m7 (minor seventh)
  - maj7 (major seventh)
  - dim (diminished)
  - aug (augmented)
  - sus2 and sus4 (suspended)
  Each chord sounds from the octave of C3 (MIDI 48).
- **Note words (A tune tab)**: a letter from A to G, an optional sharp or flat, and an optional octave from 2 to 6. Without an octave, the note is in octave 4, so C is C4 (MIDI 60). Each note sounds alone.
- **Unknown words**: listed as skipped. The screen then says "Skipped: …" with examples.
- **Limits**: at most 64 words are read, and the typed text is limited to 300 characters on the field.

## Request path

```text
Open /create/studio/chord-player
  Page (server) → ToolFrame + ChordPlayer (browser); no data read

Type or tap a name (browser)
  ChordPlayer → parseMusic(text, tab) → blocks shown and skipped words listed

Play (browser)
  ChordPlayer → schedules each block with tone() on the audio clock, one after another
  Each block highlights when it starts
  Repeat on: the next pass is booked halfway through the current pass, so there is no gap
  Stop, or the end of the line → clears the schedule and the highlight

Tap one block (browser)
  ChordPlayer → plays that block alone for one second
```

## Connections to other apps

- **Music studio**: the back link goes to the Music studio page. See [Craft Studios](../craft-studios/README.md).
- **Ear trainer, Rhythm trainer, Metronome, Record and listen**: the other Music tools. See [Ear trainer](../ear-trainer/README.md), [Rhythm trainer](../rhythm-trainer/README.md), [Metronome](../metronome/README.md), and [Record and listen](../record-and-listen/README.md).
- **Practice Log**: the player does not write to it.

## AI and external calls

- **AI model**: none.
- **External services**: none.
- **User data sent**: none.
- **Failure the person sees**: "This browser cannot play sound." when the browser has no Web Audio. Skipped words are listed with examples, so the person can correct the line.
- **eu-compliance-review**: does not apply to this tool, because it handles no personal data and calls no model. The Create layout still requires sign-in for the page.
