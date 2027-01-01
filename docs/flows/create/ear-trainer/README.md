# Ear trainer

## Summary

The Ear trainer plays sounds and asks the person to name what they heard. It has six practice modes. Most modes play two notes one after another and ask how far apart they are (an interval). The Higher or lower mode asks whether the second note is higher, lower, or the same. The Chords mode plays a chord and asks what kind it is. A round is ten sounds. Every answer is saved as a practice result, and the screen shows the round's progress, this week's trend, and the sounds the person misses most.

In the catalogue it sits in the Create category, in the **Practise** group, with the one-line purpose "Listen and name what you heard." and the modes "Higher or lower, 5th or octave, Easy intervals, Six intervals, All intervals, Chords" (`docs/APP_CATALOGUE.md`, section "## Create (14)").

Terms used in this document:

- **Interval**: the distance between two notes, counted in semitones (the smallest step on a piano, including black keys). An octave is 12 semitones; a perfect fifth is 7.
- **Semitone**: one half step.
- **Chord**: three notes sounded together. Major, minor, diminished, and augmented are the four kinds asked about.
- **Round**: ten sounds in a row. The round result shows how many were right and which sounds were missed.
- **Root**: the starting note of a sound. The question sound is built from a root between C3 and B4.
- **Practice result**: one saved row for each answer.

## Where it is reached

- **Navigation board**: Create, **Practise** group, "Ear trainer".
- **Studio page**: Craft Studios, then Music (`/create/studio/music`), under "Music tools". The card text is "Listen and name notes, intervals and chords."
- **Music plan**: the "Today, about 10 minutes" card on the Music studio page links to the ear trainer with a mode in the address. Each of the four weeks sets one mode (see Sub-apps below).
- **Mind Gym page**: `/gym` lists the studio tools as drills. The drill links to `/create/studio/ear-trainer`.
- **URL**: `/create/studio/ear-trainer`, with an optional mode: `/create/studio/ear-trainer?mode=<id>`. The page file is `webui/src/app/(authenticated)/create/studio/ear-trainer/page.tsx`.
- **Mode ids in the address**: `direction` (Higher or lower), `pair` (5th or octave), `easy` (Easy intervals), `six` (Six intervals), `intervals` (All intervals), `chords` (Chords). A missing or unknown id opens Higher or lower.
- **Redirect from an old address**: `/gym/studio/ear-trainer` moves permanently to `/create/studio/ear-trainer` (rule `/gym/studio/:path*` in `webui/next.config.ts`).
- **Back link**: "← Music", to `/create/studio/music`.

## Sub-apps, tabs, and modes

All six modes share one page, one round rule, one results file, and one progress panel. Each has its own results, named by its id.

- **Higher or lower** (id `direction`): the second note is 5 semitones higher, 5 lower, or the same note. Answers: "Higher", "Lower", "Same".
- **5th or octave** (id `pair`): a perfect fifth (7 semitones) or an octave (12 semitones). Answers: "Perfect 5th", "Octave".
- **Easy intervals** (id `easy`): major third, perfect fifth, or octave.
- **Six intervals** (id `six`): major second, major third, perfect fourth, perfect fifth, major sixth, or octave.
- **All intervals** (id `intervals`): all twelve intervals from minor second to octave, one to twelve semitones.
- **Chords** (id `chords`): the notes sound together. Answers: "Major", "Minor", "Diminished", "Augmented".

The Music studio's four-week path (`webui/src/features/gym/studio/lib/ladder.ts`) uses these modes as follows: week 1 Higher or lower, week 2 5th or octave, week 3 Easy intervals, week 4 Six intervals. The week's mode is the one the Music page links to; on this page, any mode can still be chosen.

## Access

- **Login**: required. The Create layout (`webui/src/app/(authenticated)/create/layout.tsx`) calls `validateIdentity()`.
- **Server-side check**: `readStudioResults()` (`webui/src/features/gym/studio/data.ts`) calls `validateIdentity()`. The save action `logStudioAction` (`webui/src/features/gym/studio/actions.ts`) calls it again.
- **Other roles**: no extra role check for this page.

## Exits and outcomes

- **Back link**: "← Music" returns to the Music studio page. Nothing is saved by leaving.
- **Round result**: "Start another round" begins a new round of ten. "Back to the music plan" links to the Music studio page.
- **Changing mode**: the round ends at once, and its answers are not shown again. Answers already given were saved one by one.
- **Save failure**: the round continues. "Your last result was not saved. You can keep practising." appears in the side panel.

## Architecture and design summary

- **Parts**: a server page that reads the mode from the address, a client component that plays the sounds and keeps the round, and pure rules for modes, questions, and round summaries. Details are in `architecture.md`.
- **Screens**: a question card, a round result card, and a "This round" side panel. Layout and patterns are in `design.md`.
- **Stored data**: one practice-log entry and one activity-log entry per answer. Fields are in `data.md`.
- **Pages and steps**: in `flow.md`.
- **What is built and what is not**: in `requirements.md`.

## Open questions

- The question is sound only. The note names appear only after an answer. A person who cannot hear the sound cannot start a round with any information on screen (see `requirements.md`).
- Each answer adds one activity-log entry, so a round of ten adds ten. Whether that is the intended count was not confirmed from the code comments.
- The Music studio's card for this tool says "Listen and name notes, intervals and chords." The modes include only intervals and chords; single notes are not asked about.
- Checked by reading only: the round rules and the question rules (`ear-round.ts`, `music.ts`) were read. The unit tests `webui/src/features/gym/studio/lib/ear-modes.test.ts` and `ear-round.test.ts` were not run.
- Not checked: how the sounds sound on real speakers and headphones, and whether the two notes are clear at the chosen speed.

## Index

- [architecture.md](architecture.md): parts, server and browser split, request path, connections, and external calls.
- [flow.md](flow.md): numbered steps and the one page specification.
- [design.md](design.md): layout on desktop and phone, patterns, colour roles, and rules.
- [data.md](data.md): stored records, fields, lifecycle, and the example record.
- [requirements.md](requirements.md): numbered requirements with status, acceptance checks, and sources.
- Related: [Craft Studios](../craft-studios/README.md), [Rhythm trainer](../rhythm-trainer/README.md), [Metronome](../metronome/README.md), [Record and listen](../record-and-listen/README.md), Practice Log app (organise category, not yet documented in this folder).
- Platform architecture: [webui architecture](../../../webui/architecture.md).
