# Rhythm trainer: requirements

Status meanings: **Built** (the code does it), **Partial** (some of it), **Not built** (the catalogue asks for it and the code does not do it), **Unknown** (not settled by reading the code). Each check was judged by reading the code; none was run in a browser or with sound.

## Functional requirements

1. **RHYTHM-TRAINER-FR-01: Listen to a rhythm.** Status: Built.
   - "Listen" plays four count-in clicks and then the pattern as tones. It does not score.
   - Acceptance: press "Listen" at Easy; the status reads "Listen: 4 clicks, then the rhythm." and no result is saved.
   - Source: `webui/src/features/gym/studio/components/RhythmTrainer.tsx` (`run("listen")`); `webui/src/features/gym/studio/lib/rhythm.ts` (`onsetTimes`).

2. **RHYTHM-TRAINER-FR-02: Tap it back.** Status: Built.
   - "Tap it back" plays four count-in clicks and then records the taps for one bar. The pad counts the taps.
   - Acceptance: press "Tap it back", tap the pad four times in the bar; the pad reads "Tap here (4)" and the try is scored at the end.
   - Source: `RhythmTrainer.tsx` (`run("tap")`, `tap`).

3. **RHYTHM-TRAINER-FR-03: Fifteen patterns in three levels.** Status: Built.
   - There are five patterns each at Easy, Medium, and Hard, all in one bar of sixteen sixteenth slots.
   - Acceptance: the pattern list in `rhythm.ts` has fifteen entries, five per level.
   - Source: `webui/src/features/gym/studio/lib/rhythm.ts` (`PATTERNS`, `SLOTS`).

4. **RHYTHM-TRAINER-FR-04: Score out of 100.** Status: Built.
   - Each tap is matched to the nearest unused clap within a hit window. Full marks inside the first 30 percent of the window, half marks at its edge. Each extra tap takes half a point off. The score is out of 100.
   - Acceptance: with all claps tapped exactly on time and no extra taps, the score is 100.
   - Source: `rhythm.ts` (`hitWindow`, `matchTaps`, `scoreTaps`). The unit tests were not run.

5. **RHYTHM-TRAINER-FR-05: Feedback on the grid.** Status: Built.
   - After a try, each clap is marked on time, early, late, or missed, and each extra tap is counted under its slot.
   - Acceptance: a clap tapped about 120 milliseconds late (inside the hit window, but beyond half of it) shows an arrow pointing right on its slot. A clap tapped within half the window shows a check mark.
   - Source: `webui/src/features/gym/studio/lib/rhythm-feedback.ts` (`slotMarks`); `RhythmTrainer.tsx` (`CLAP`).

6. **RHYTHM-TRAINER-FR-06: Average offset sentence.** Status: Built.
   - When the average offset of the hits is 40 milliseconds or more, the status says "You tend to be late" or "You tend to be early", with the size.
   - Acceptance: an average of +55 milliseconds gives "You tend to be late (about 55 ms)."
   - Source: `RhythmTrainer.tsx` (status line); `rhythm.ts` (`offsetMs`).

7. **RHYTHM-TRAINER-FR-07: One saved result per scored try with a tap.** Status: Built.
   - A try that had at least one tap saves one result with the score out of 100. A try with no taps and a stopped try save nothing.
   - Acceptance: press "Tap it back" and press "Stop" before the bar ends; no practice entry is written.
   - Source: `RhythmTrainer.tsx` (`run`, `stop`, the save condition `taps.current.length`).

8. **RHYTHM-TRAINER-FR-08: Suggest the next level.** Status: Built.
   - A score of 85 or more at Easy suggests Medium; at Medium, Hard. Nothing is locked.
   - Acceptance: a score of 85 at Easy shows "Move up to Medium"; a score of 84 does not.
   - Source: `rhythm-feedback.ts` (`suggestNext`); `RhythmTrainer.tsx`.

9. **RHYTHM-TRAINER-FR-09: Pattern shown at Easy only at start.** Status: Built.
   - Easy opens with its pattern shown; Medium and Hard open with it hidden until after a try. The person can show or hide it.
   - Acceptance: open `?level=Hard`; the card reads "The pattern is hidden. Listen, then tap what you heard. It appears after your try."
   - Source: `RhythmTrainer.tsx` (`shown` state); page `page.tsx` (`level`).

10. **RHYTHM-TRAINER-FR-10: Recent scores.** Status: Built.
    - The recent-scores card shows the last seven scores at the level as bars, oldest first, with this week's and the week before's averages.
    - Acceptance: after three saved tries at Easy, the list has three bars labelled "Last 3 scores at Easy, oldest first".
    - Source: `rhythm-feedback.ts` (`recentScores`); `results.ts` (`weekTrend`); `RhythmTrainer.tsx`.

11. **RHYTHM-TRAINER-FR-11: Keyboard tapping.** Status: Built.
    - While the pad has focus, Space or Enter taps. Repeated key presses from a held key do not count twice.
    - Acceptance: with the pad focused during a try, pressing Space four times gives "Tap here (4)".
    - Source: `RhythmTrainer.tsx` (pad `onKeyDown`, `onKeyUp`).

12. **RHYTHM-TRAINER-FR-12: Save failure is shown and practice continues.** Status: Built.
    - A failed save shows "Your last result was not saved. You can keep practising." and the score stays on screen.
    - Acceptance: with the save action failing, the score is still shown and "Tap it back again" still runs.
    - Source: `webui/src/features/gym/studio/components/results.tsx`; `RhythmTrainer.tsx`.

13. **RHYTHM-TRAINER-FR-13: Tap timing follows the audio clock.** Status: Partial.
    - Taps are timed from the audio context's clock, minus the output delay the browser reports. Wireless headphones can still add delay that the code cannot see; the screen warns about this after a try.
    - Acceptance: a steady tap on the beat gives a small average offset on wired headphones. Not tested. The wireless note appears after every try; it is not tied to the connection type.
    - Source: `RhythmTrainer.tsx` (`tap`, `outputLatency`); the note line "Wireless headphones add delay, which can make you look late."

14. **RHYTHM-TRAINER-FR-14: Timing on real devices.** Status: Unknown.
    - Whether the hit window and the scores feel fair on common phones and laptops was not tested.
    - Acceptance: a test group taps a known pattern on three devices and the scores agree within 5 points.
    - Source: `rhythm.ts` (`hitWindow`).

## Non-functional requirements

- **Accessibility**: the step strip uses `aria-current`; the status and score are status regions; the grid is hidden from assistive technology and the sentence carries the counts; a screen-reader click counts as a tap; the pad has a visible focus ring. Audio-only question: the pattern is heard, and it is shown only at Easy or after a try. Source: `RhythmTrainer.tsx`. Not audited against WCAG 2.2 AA.
- **Language**: interface text is English, written in the code. Source: `RhythmTrainer.tsx`.
- **Retention**: the practice log keeps its newest 5,000 entries; the activity log keeps its newest 50,000. Source: `webui/src/features/gym/practice/lib/log.ts`; `webui/src/features/activity-log/lib/entries.ts`.
- **Privacy**: saved scores are personal data linked to the signed-in person. No taps or audio are saved or sent. Source: `actions.ts`, `RhythmTrainer.tsx`. eu-compliance-review applies.
- **Performance**: the count-in and pattern are scheduled on the audio clock ahead of time, so tone timing does not depend on the page's timers. Source: `RhythmTrainer.tsx` (`run`).

## Open questions about requirements

- Whether a try with no taps should show "0 out of 100" is a display choice; nothing is saved for it (FR-07).
- Each scored try adds one activity-log entry (see `README.md`).
