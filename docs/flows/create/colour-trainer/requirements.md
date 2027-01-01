# Colour trainer: requirements

Status meanings: **Built** (the code does it), **Partial** (some of it), **Not built** (the catalogue asks for it and the code does not do it), **Unknown** (not settled by reading the code). Each check was judged by reading the code; none was run in a browser.

## Functional requirements

1. **COLOUR-TRAINER-FR-01: Match by sliders.** Status: Built.
   - The person sees a target swatch and a "Yours" swatch, and moves hue, saturation, and lightness sliders to match.
   - Acceptance: moving any slider changes the "Yours" swatch at once; the target does not change until "Next colour".
   - Source: `webui/src/features/gym/studio/components/ColourTrainer.tsx` (`Match`, `SLIDERS`).

2. **COLOUR-TRAINER-FR-02: Match score out of 100.** Status: Built.
   - "Check my match" gives a score from 0 to 100 that falls as the two colours look more different, with a closeness word.
   - Acceptance: when the guess equals the target, the score is 100 and the text reads "100 out of 100. Almost the same."
   - Source: `webui/src/features/gym/studio/lib/colour.ts` (`matchScore`); `colour-feedback.ts` (`closenessWord`).

3. **COLOUR-TRAINER-FR-03: Feedback per slider.** Status: Built.
   - Three lines say for each slider whether it is right on, or how far off it is and which way, with the target and the guess.
   - Acceptance: a hue 10 degrees past the target gives "Hue: 10° past the target (...)"; a difference of 3 or less gives "right on".
   - Source: `colour-feedback.ts` (`matchFeedback`, `signedGap`, `RIGHT_ON = 3`).

4. **COLOUR-TRAINER-FR-04: Hue wraps the colour wheel.** Status: Built.
   - Hue differences count the short way round the wheel, so 355 and 5 are 10 apart.
   - Acceptance: `signedGap("h", {h: 355}, {h: 5})` gives 10.
   - Source: `colour-feedback.ts` (`signedGap`). The unit test was not run.

5. **COLOUR-TRAINER-FR-05: One saved result per match check.** Status: Built.
   - Each "Check my match" saves one result with the score out of 100. Moving sliders saves nothing.
   - Acceptance: press "Check my match" twice on one target; the second press is not possible because the button changes to "Next colour". One result is saved.
   - Source: `ColourTrainer.tsx` (`Match`, `results.save`).

6. **COLOUR-TRAINER-FR-06: Sliders lock after a check.** Status: Built.
   - After a check, the sliders cannot change until "Next colour".
   - Acceptance: after checking, moving a slider has no effect.
   - Source: `ColourTrainer.tsx` (`disabled={checked}`).

7. **COLOUR-TRAINER-FR-07: Find the opposite.** Status: Built.
   - The start colour is shown with four options. Exactly one option is 180 degrees from the start hue. The other three are 60 degrees either side, or 110 degrees away.
   - Acceptance: after picking the right option, the text reads "Yes: option N is opposite. Start hue X°, opposite hue Y°."
   - Source: `webui/src/features/gym/studio/lib/colour.ts` (`complementRound`); `colour-feedback.ts` (`oppositeHue`).

8. **COLOUR-TRAINER-FR-08: One saved result per opposite answer.** Status: Built.
   - Each answer saves one result: 1 when right, 0 when wrong, out of 1. "Skip" and "Next colour" save nothing.
   - Acceptance: picking a wrong option saves a result with correct 0 and total 1.
   - Source: `ColourTrainer.tsx` (`Opposite`, `results.save`).

9. **COLOUR-TRAINER-FR-09: Progress panel.** Status: Built.
   - For each mode, the panel shows today's checks and average, and the average for the last 7 days and the 7 days before.
   - Acceptance: after one match check of 90 today, the panel reads "Today: 1 check, 90% on average." under "Match a colour".
   - Source: `ColourTrainer.tsx` (`Progress`, `ModeLine`); `colour-feedback.ts` (`practiceSummary`).

10. **COLOUR-TRAINER-FR-10: Example when there is no result.** Status: Built.
    - With no saved checks, the panel shows "No scores yet" and the example sentence.
    - Acceptance: with an empty history, the panel shows the example.
    - Source: `ColourTrainer.tsx` (`EmptyState`).

11. **COLOUR-TRAINER-FR-11: Name the colour.** Status: Not built.
    - The catalogue says the tool trains people to "match and name colours". No step asks the person to name or choose a colour name.
    - Acceptance: a step exists where the person types or chooses a colour name and is told if it is right.
    - Source: `docs/APP_CATALOGUE.md`, section "## Create (14)", the Colour trainer entry.

12. **COLOUR-TRAINER-FR-12: Save failure is shown and practice continues.** Status: Built.
    - A failed save shows "Your last result was not saved. You can keep practising." in the progress panel and does not stop the drill.
    - Acceptance: with the save action failing, the next round still works.
    - Source: `webui/src/features/gym/studio/components/results.tsx` (`useResults`); `ColourTrainer.tsx` (`Progress`).

13. **COLOUR-TRAINER-FR-13: Colours are checked by eye, not by a device.** Status: Unknown.
    - Colours are set in hue, saturation, and lightness and shown on the screen. Whether the person's screen shows them accurately was not tested.
    - Acceptance: on a calibrated monitor, the target and "Yours" swatches match the numbers shown.
    - Source: `webui/src/features/gym/studio/lib/colour.ts` (`css`).

## Non-functional requirements

- **Accessibility**: sliders are native range inputs with a value text; option buttons have names; results are status regions; the focus ring is visible. The swatch label reads "Yours colour" (see Open questions). Source: `ColourTrainer.tsx`.
- **Language**: interface text is English, written in the code. Source: `ColourTrainer.tsx`.
- **Retention**: the practice log keeps its newest 5,000 entries. Source: `webui/src/features/gym/practice/lib/log.ts`.
- **Privacy**: saved scores are personal data linked to the signed-in person. No colour values are saved. Source: `actions.ts`. eu-compliance-review applies.
- **Performance**: the score and feedback are computed in the browser at once, with no network call. Source: `colour.ts`, `ColourTrainer.tsx`.

## Open questions about requirements

- Catalogue tab names ("Match", "Opposite") differ from the screen labels ("Match a colour", "Find the opposite"). See `README.md`.
- The swatch accessible label is built as the word plus "colour", which reads "Yours colour" and "Target colour". Not tested with a screen reader.
