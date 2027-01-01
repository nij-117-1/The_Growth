# Metronome: architecture

## Parts

- **Page (server component)**: `webui/src/app/(authenticated)/create/studio/metronome/page.tsx`. Renders the shared frame and the metronome. It reads no data. Page title: "Metronome | Studio".
- **Frame**: `webui/src/features/gym/studio/components/ToolFrame.tsx` (standard width). Draws the back link "← Music", the heading, and the blurb "A steady click to practise with.".
- **Metronome (client component)**: `webui/src/features/gym/studio/components/Metronome.tsx`. Holds the speed, the beats in a bar, the silent-bar setting, the running state, the current beat shown, the error message, and the scheduling. It has three parts: the beat row with Start (left column on wide screens), the speed and settings (right column), and the notes.
- **Beat row**: inside `Metronome.tsx`. One numbered circle per beat in the bar. It is hidden from assistive technology.
- **Audio**: `webui/src/features/gym/studio/components/audio.ts`. `useAudio` creates one Web Audio context on the first press and closes it when the page is left. `tone` plays one short triangle-wave click.
- **Choices control**: `webui/src/features/gym/studio/components/Choices.tsx`, used for "Beats in a bar" and "Silent bars".
- **Pure click rules**: `webui/src/features/gym/studio/lib/metronome.ts`:
  - `clickFor`: whether a beat is accented (first beat of a bar) and whether its bar is silent.
  - `beatSeconds`: the time from one beat to the next.
  - `clampBpm`, `MIN_BPM` (40), `MAX_BPM` (208): the speed limits.
  - `tempoName`: the tempo name and gloss for a speed.

## Server and browser split

- **Server**: renders the page. Nothing is read from or written to the server while the metronome runs.
- **Browser**: all the work. The clicks are scheduled with the audio clock, and the display is updated by timers.
- **Why it matters**: pressing Start makes no network call, and nothing the person does leaves the browser.

## How the clicks are scheduled

```text
Press Start (browser)
  audio() → creates or resumes the audio context
  schedule(): for each beat due in the next 0.15 seconds
    → clickFor(beat, beats per bar, silent bars) → accented? silent?
    → if not silent: tone(context, 1500 or 1000 Hz, exact time, short click)
    → a display timer is set to show this beat when it sounds
  setInterval(schedule, 25 ms) keeps the queue filled
  If the tab slept, the next beat is taken from now, not from the missed beats
Press Stop → clears the interval and the display timers → the beat row clears
Leave the page → the effect cleanup clears the interval and the display timers
```

## Connections to other apps

- **Music studio**: the back link goes to the Music studio page. See [Craft Studios](../craft-studios/README.md).
- **Ear trainer, Rhythm trainer, Chord and tune player, Record and listen**: the other Music tools. See [Ear trainer](../ear-trainer/README.md), [Rhythm trainer](../rhythm-trainer/README.md), and [Record and listen](../record-and-listen/README.md).
- **Practice Log**: the Metronome does not write to it. The Practice Log's own timer is a separate tool (the Practice Log app is in the organise category and is not documented in this folder yet).

## AI and external calls

- **AI model**: none.
- **External services**: none.
- **User data sent**: none.
- **Failure the person sees**: "This browser cannot play sound." when the browser has no Web Audio. No click plays.
- **eu-compliance-review**: does not apply to this tool, because it handles no personal data and calls no model. The Create layout still requires sign-in for the page.
