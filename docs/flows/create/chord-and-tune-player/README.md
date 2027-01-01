# Chord and tune player

## Summary

The Chord and tune player turns typed text into sound. In the **Chords** tab, the person types chord names such as "C Am F G" and hears the progression, with each chord lasting two beats. In the **A tune** tab, the person types note names such as "E D C D E E E" and hears the tune, one note per beat. The typed line is shown as a row of blocks; a block can be tapped to hear that chord or note alone. Repeat loops the line for practice along. Nothing is saved, and nothing leaves the browser.

In the catalogue it sits in the Create category, in the **Tools** group, with the one-line purpose "Type chords or a tune and hear it." and the tabs "Chords, Notes" (`docs/APP_CATALOGUE.md`, section "## Create (14)"). The screen's second tab is labelled "A tune", not "Notes" (see Open questions).

Terms used in this document:

- **Chord**: several notes sounded together. A name such as "Am" means A minor.
- **Tune**: notes sounded one after another.
- **Progression**: a row of chords in order.
- **Block**: one chord or note in the typed line, shown as a button with its name and its note names.
- **Beat**: one pulse at the chosen speed.
- **Repeat**: when on, the line plays again from the start after it finishes, with no gap.

## Where it is reached

- **Navigation board**: Create, **Tools** group, "Chord and tune player".
- **Studio page**: Craft Studios, then Music (`/create/studio/music`), under "Music tools". The card text is "Type chords or notes and hear them."
- **Mind Gym page**: `/gym` lists the studio tools as drills. The drill links to `/create/studio/chord-player`.
- **URL**: `/create/studio/chord-player`. The page file is `webui/src/app/(authenticated)/create/studio/chord-player/page.tsx`.
- **Redirect from an old address**: `/gym/studio/chord-player` moves permanently to `/create/studio/chord-player` (rule `/gym/studio/:path*` in `webui/next.config.ts`).
- **Back link**: "← Music", to `/create/studio/music`.

## Sub-apps, tabs, and modes

- **Chords**: the "What you type" choice "Chords". Words are chord names from the list in `architecture.md`. Each sounds for two beats.
- **A tune** (the catalogue calls it "Notes"): the "What you type" choice "A tune". Words are note names, with an optional accidental and an optional octave. Each sounds for one beat.

Each tab keeps its own text. Switching tabs stops playback but keeps what was typed in each tab.

## Access

- **Login**: required. The Create layout (`webui/src/app/(authenticated)/create/layout.tsx`) calls `validateIdentity()` before the page renders. The page reads no data.
- **Server-side check**: none for this tool's own data, because it has none.
- **Other roles**: no extra role check.

## Exits and outcomes

- **Back link**: "← Music" returns to the Music studio page. Playback stops when the page is left.
- **Clear**: empties the typed line. "Put back" restores the line after a Clear (one step back only).
- **Example**: "Start with one of these" fills the line and switches to the matching tab.
- **Nothing is saved**: the tool writes no practice result and no activity entry.

## Architecture and design summary

- **Parts**: a server page with a frame, and one client component that parses the typed text, schedules the sounds, and shows the blocks, the speed, the repeat option, and the typing field. Details are in `architecture.md`.
- **Screens**: a playback card at the top (blocks, speed, Play, Repeat), and a "Your music" card below (tabs, the typing field, the key buttons, examples, and Clear). Layout and patterns are in `design.md`.
- **Stored data**: none. See `data.md`.
- **Pages and steps**: in `flow.md`.
- **What is built and what is not**: in `requirements.md`.

## Open questions

- The catalogue names the second tab "Notes"; the screen says "A tune". This document uses the screen's label.
- The Music studio's card for this tool says "Type chords or notes and hear them." The screen's own blurb says "Type it, then hear it." Both are in the code. The page title is "Chord and tune player".
- Checked by reading only: the chord and note parsing (`chords.ts`) and the playback timing (`progression.ts`) were read. The unit tests `webui/src/app/(authenticated)/create/studio/chord-player/parse.test.ts`, `webui/src/features/gym/studio/lib/chords.test.ts`, and `progression.test.ts` were not run.
- Not checked: whether the sound is in tune and at a comfortable loudness on real speakers.
