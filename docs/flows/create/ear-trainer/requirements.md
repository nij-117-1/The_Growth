# Ear trainer: requirements

Status meanings: **Built** (the code does it), **Partial** (some of it), **Not built** (the catalogue asks for it and the code does not do it), **Unknown** (not settled by reading the code). Each check was judged by reading the code; none was run in a browser or with sound.

## Functional requirements

1. **EAR-TRAINER-FR-01: Six modes.** Status: Built.
   - The person can choose Higher or lower, 5th or octave, Easy intervals, Six intervals, All intervals, or Chords.
   - Acceptance: selecting "Chords" changes the question to "What kind of chord is this?" and the answers to "Major", "Minor", "Diminished", "Augmented".
   - Source: `webui/src/features/gym/studio/lib/music.ts` (`EAR_MODES`); `EarTrainer.tsx` (`Choices` "Practise").

2. **EAR-TRAINER-FR-02: Mode from the address.** Status: Built.
   - `?mode=<id>` selects the mode. An unknown or missing id selects Higher or lower.
   - Acceptance: `/create/studio/ear-trainer?mode=six` shows "Six intervals" selected; `?mode=nope` shows "Higher or lower".
   - Source: `webui/src/app/(authenticated)/create/studio/ear-trainer/page.tsx`; `EarTrainer.tsx` (`initialMode`).

3. **EAR-TRAINER-FR-03: Rounds of ten.** Status: Built.
   - A round has ten sounds, and the result appears after the tenth answer.
   - Acceptance: after ten answers, the card reads "Round of 10 done" and shows "N of 10 right".
   - Source: `webui/src/features/gym/studio/lib/ladder.ts` (`DAILY.earAnswers`); `ear-round.ts` (`ROUND_SIZE`, `summariseRound`).

4. **EAR-TRAINER-FR-04: Sound content.** Status: Built.
   - Roots are chosen between C3 and B4. Two-note modes play the root, then the second note 0.7 seconds later. Chords play together for 1.6 seconds.
   - Acceptance: a two-note question plays two notes separated by about 0.7 seconds; a chord question plays its notes together.
   - Source: `music.ts` (`makeQuestion`); `EarTrainer.tsx` (`play`).

5. **EAR-TRAINER-FR-05: One result per answer.** Status: Built.
   - Each answer saves one result, 1 when right and 0 when wrong, out of 1. Replaying a sound saves nothing.
   - Acceptance: pick a wrong answer; one practice-log entry is written with correct 0 and total 1.
   - Source: `EarTrainer.tsx` (`answer`, `results.save`).

6. **EAR-TRAINER-FR-06: No immediate repeat.** Status: Built.
   - A new question never has the same root and answer as the one before it.
   - Acceptance: with a fixed random source that returns the same values, the root moves by one semitone instead of repeating.
   - Source: `music.ts` (`makeQuestion`, `previous` check).

7. **EAR-TRAINER-FR-07: Weak sounds come up more often.** Status: Built.
   - Sounds missed most in the last 60 answers (at least 3 answers, under 80 percent right) come up in about half of the questions. The two weakest are named on screen.
   - Acceptance: after three misses on "Octave", the side panel reads "You miss Octave most, so they come up more often."
   - Source: `webui/src/features/gym/studio/lib/results.ts` (`weakest`); `music.ts` (`makeQuestion`, `focus`); `EarTrainer.tsx`.

8. **EAR-TRAINER-FR-08: Round summary with misses.** Status: Built.
   - The round result lists the sounds missed, most missed first, with a count when a sound was missed more than once.
   - Acceptance: a round with two "Major 3rd" misses shows "Major 3rd × 2" under "Missed this round".
   - Source: `ear-round.ts` (`summariseRound`); `EarTrainer.tsx`.

9. **EAR-TRAINER-FR-09: Keyboard.** Status: Built.
   - Digits 1 to the number of answers pick an answer while a question is open. Space plays the question, or goes on after an answer, or starts a round when idle.
   - Acceptance: with a question open in Higher or lower, pressing "3" picks "Same".
   - Source: `EarTrainer.tsx` (keydown effect); `ear-round.ts` (`choiceForKey`).

10. **EAR-TRAINER-FR-10: Gap after an answer.** Status: Built.
    - After an answer, a 13-cell ruler and the words show the gap in semitones ("N semitones up." or "N semitones down." or "The same note twice."). Chords list their notes.
    - Acceptance: after the answer "Perfect 5th" in 5th or octave, the words read "7 semitones up." and eight of the 13 cells are filled (cells 0 to 7 are drawn as filled, so the ruler shows one more cell than the gap).
    - Source: `EarTrainer.tsx` (`Gap`); `ear-round.ts` (`semitoneSpan`).

11. **EAR-TRAINER-FR-11: Trend and today's count.** Status: Built.
    - The side panel shows the last 7 days and the 7 days before for the mode, and today's answer count.
    - Acceptance: after five answers today in this mode, the panel reads "Today in this practise: 5 answers."
    - Source: `EarTrainer.tsx`; `results.ts` (`weekTrend`).

12. **EAR-TRAINER-FR-12: Example when empty.** Status: Built.
    - With no answers in a mode, the side panel shows "No answers in this practise yet" and the example about a perfect fifth and "Twinkle, Twinkle, Little Star".
    - Acceptance: a new person sees the example before the first answer.
    - Source: `EarTrainer.tsx` (`EmptyState`).

13. **EAR-TRAINER-FR-13: Memory aids.** Status: Built.
    - Each interval in the interval modes (not Higher or lower, and not chords) has a tune that starts with it, shown in "Meet the sounds first" as "Think of …".
    - Acceptance: "Octave" shows "Think of Somewhere over the Rainbow".
    - Source: `music.ts` (`HOOKS`); `EarTrainer.tsx` (details list).

14. **EAR-TRAINER-FR-14: Save failure is shown and the round continues.** Status: Built.
    - A failed save shows "Your last result was not saved. You can keep practising." and the round goes on.
    - Acceptance: with the save action failing, the next sound still plays.
    - Source: `webui/src/features/gym/studio/components/results.tsx`; `EarTrainer.tsx`.

15. **EAR-TRAINER-FR-15: Sounds are not saved or sent.** Status: Built.
    - Only the answer result is sent to the server. Audio is generated in the browser and is not recorded.
    - Acceptance: the save action's input has only activity, correct, and total.
    - Source: `actions.ts` (`result` schema); `audio.ts` (Web Audio oscillator).

16. **EAR-TRAINER-FR-16: Name single notes.** Status: Unknown.
    - The Music studio's card for this tool reads "Listen and name notes, intervals and chords." The modes ask only about intervals and chords; no mode asks for a single note's name.
    - Acceptance: a mode exists where the person names one note that is played alone.
    - Source: `webui/src/features/gym/studio/studios.ts` (`BROWSER_TOOLS`, Ear trainer blurb); `music.ts` (`EAR_MODES`). The catalogue does not list this, so it is Unknown rather than Not built.

17. **EAR-TRAINER-FR-17: Sounds are clear on real devices.** Status: Unknown.
    - The tones are triangle waves with short fades. Whether the two notes are clear at every speed and on common speakers was not tested.
    - Acceptance: on a phone and a laptop speaker, each interval can be named by a listener in a test round.
    - Source: `audio.ts` (`tone`); `EarTrainer.tsx` (`play`).

## Non-functional requirements

- **Accessibility**: Partial. The answers, results, progress, and keyboard use are accessible, but the question is sound only until an answer is given. A person who cannot hear the sound has no visual version of the question. Source: `EarTrainer.tsx`. The project target is WCAG 2.2 AA (see `webui/AGENTS.md`); this was not audited.
- **Language**: interface text is English, written in the code. Source: `EarTrainer.tsx`, `music.ts`.
- **Retention**: the practice log keeps its newest 5,000 entries; the activity log keeps its newest 50,000. Source: `webui/src/features/gym/practice/lib/log.ts`; `webui/src/features/activity-log/lib/entries.ts`.
- **Privacy**: saved answers are personal data linked to the signed-in person. No audio is saved or sent. Source: `actions.ts`, `audio.ts`. eu-compliance-review applies.
- **Performance**: each tone is a short oscillator; a round creates one context per page. Source: `audio.ts`.

## Open questions about requirements

- Each answer adds one activity-log entry, so one round of ten adds ten. Whether that count is intended was not confirmed (see `README.md`).
- The trend and weak-sound numbers are worked out from stored entries on each visit. Their accuracy was not tested against a full history.
