# Chord and tune player: requirements

Status meanings: **Built** (the code does it), **Partial** (some of it), **Not built** (the catalogue asks for it and the code does not do it), **Unknown** (not settled by reading the code). Each check was judged by reading the code; none was run in a browser or heard.

## Functional requirements

1. **CHORD-AND-TUNE-PLAYER-FR-01: Hear typed chords.** Status: Built.
   - Typed chord names (for example "C Am F G") play in order, each chord for two beats.
   - Acceptance: play "C Am F G" at Medium (100 beats a minute); four chords sound, each 1.2 seconds long.
   - Source: `webui/src/features/gym/studio/components/ChordPlayer.tsx` (`schedule`); `webui/src/features/gym/studio/lib/progression.ts` (`soundLength`); `lib/chords.ts` (`parseMusic`).

2. **CHORD-AND-TUNE-PLAYER-FR-02: Hear a typed tune.** Status: Built.
   - Typed note names (for example "E D C D E E E") play in order, one beat each.
   - Acceptance: play "C C G G A A G" at Medium; seven notes sound, each 0.6 seconds long.
   - Source: `ChordPlayer.tsx`; `progression.ts`; `chords.ts`.

3. **CHORD-AND-TUNE-PLAYER-FR-03: Chord names.** Status: Built.
   - The chord endings are: none (major), m, 7, m7, maj7, dim, aug, sus2, sus4. Sharps and flats are accepted.
   - Acceptance: "Bbm7" is read as B flat minor seventh and gives four notes; "Cx" is skipped.
   - Source: `webui/src/features/gym/studio/lib/chords.ts` (`QUALITIES`, `ROOTS`).

4. **CHORD-AND-TUNE-PLAYER-FR-04: Notes with octaves.** Status: Built.
   - A note with no octave is in octave 4; an octave from 2 to 6 may be added.
   - Acceptance: "C5" is one octave above "C"; "H" is skipped.
   - Source: `chords.ts` (`parseMusic`, notes branch).

5. **CHORD-AND-TUNE-PLAYER-FR-05: Skipped words are shown.** Status: Built.
   - Unreadable words are listed after "Skipped:", with examples of valid names for the tab.
   - Acceptance: type "C Xyz" in the Chords tab; the line reads "Skipped: Xyz. Try names like C, Am, G7 or Dm7."
   - Source: `ChordPlayer.tsx` (skipped line); `chords.ts` (`bad`).

6. **CHORD-AND-TUNE-PLAYER-FR-06: Blocks show the sounds.** Status: Built.
   - Each readable word is a block with its name and its note names, in order.
   - Acceptance: "C" shows a block named "C" with the note names "C E G".
   - Source: `ChordPlayer.tsx` (block list); `progression.ts` (`pitchNames`).

7. **CHORD-AND-TUNE-PLAYER-FR-07: Tap a block to hear it.** Status: Built.
   - Pressing a block plays that chord or note alone for one second and highlights it.
   - Acceptance: press the "G" block; one G chord sounds for one second.
   - Source: `ChordPlayer.tsx` (`hear`).

8. **CHORD-AND-TUNE-PLAYER-FR-08: Repeat.** Status: Built.
   - With Repeat on, the line loops with no gap until Stop. With Repeat off, it stops after the last block.
   - Acceptance: with Repeat on, the line plays a second pass starting immediately after the first.
   - Source: `ChordPlayer.tsx` (`schedule`, `loop`).

9. **CHORD-AND-TUNE-PLAYER-FR-09: Speed choices.** Status: Built.
   - Slow (70), Medium (100), and Fast (140) beats a minute. The default is Medium.
   - Acceptance: with "Fast", one chord lasts 0.857 seconds.
   - Source: `ChordPlayer.tsx` (`SPEEDS`).

10. **CHORD-AND-TUNE-PLAYER-FR-10: Clear and put back.** Status: Built.
    - Clear empties the line and keeps a copy; Put back restores it and its tab. Any edit ends the ability to put back.
    - Acceptance: press Clear, then Put back; the line returns. Type one letter after Clear; Put back disappears.
    - Source: `ChordPlayer.tsx` (`clear`, `putBack`, `change`).

11. **CHORD-AND-TUNE-PLAYER-FR-11: Examples.** Status: Built.
    - When the line is empty, example lines are offered for the tab. Pressing one fills the line and switches to its tab.
    - Acceptance: press "Jazz: Dm7 G7 Cmaj7"; the line reads "Dm7 G7 Cmaj7" in the Chords tab.
    - Source: `webui/src/features/gym/studio/lib/progression.ts` (`EXAMPLES`); `ChordPlayer.tsx` (`loadExample`).

12. **CHORD-AND-TUNE-PLAYER-FR-12: Key buttons.** Status: Built.
    - Key buttons add a chord from the key of C (C, Dm, Em, F, G, Am, Bdim) or a note (C to B, and C5) to the end of the line.
    - Acceptance: press "Am" with the line "C F"; the line reads "C F Am".
    - Source: `webui/src/features/gym/studio/lib/chords.ts` (`KEY_OF_C`); `ChordPlayer.tsx` (key group).

13. **CHORD-AND-TUNE-PLAYER-FR-13: Sound not available.** Status: Built.
    - If the browser has no Web Audio, the message "This browser cannot play sound." appears and nothing plays.
    - Acceptance: with Web Audio removed, pressing Play shows the message.
    - Source: `ChordPlayer.tsx` (`play`, `hear`); `audio.ts`.

14. **CHORD-AND-TUNE-PLAYER-FR-14: Nothing is saved or sent.** Status: Built.
    - The typed text and sounds stay in the browser. The tool writes no result.
    - Acceptance: play a line; no request is sent to the server and no practice or activity entry is written.
    - Source: `ChordPlayer.tsx` (no server import); the on-screen note "Plays in your browser. Nothing is sent anywhere." The network check was not run.

15. **CHORD-AND-TUNE-PLAYER-FR-15: Limits.** Status: Built.
    - At most 300 characters in the field and 64 words are read.
    - Acceptance: paste 400 characters; the field stops at 300.
    - Source: `ChordPlayer.tsx` (`maxLength={300}`); `chords.ts` (`MAX_ITEMS`).

## Non-functional requirements

- **Accessibility**: each block has a name; the current block is marked; the skipped line is a status region; the field has a label; the focus ring is visible. The sound itself has no visual form. Not audited against WCAG 2.2 AA.
- **Language**: interface text is English, written in the code. Note names use the English letter names (C to B). Source: `ChordPlayer.tsx`, `chords.ts`.
- **Retention**: not applicable; nothing is kept.
- **Privacy**: the typed text is not personal data held by the tool, because nothing is saved or sent. Source: `ChordPlayer.tsx`. eu-compliance-review does not apply to the tool itself.
- **Performance**: each sound is an oscillator; the player schedules them on the audio clock and clears them on Stop. Source: `ChordPlayer.tsx`.

## Open questions about requirements

- In the Chords tab, a word that is only a letter is a major chord, so "C E G" plays three major chords one after another, not one chord of three notes. Typing a chord as its notes is not supported. The catalogue does not ask for it, so it is not listed as a requirement.
- The tab name differs between the catalogue ("Notes") and the screen ("A tune") (see `README.md`).
