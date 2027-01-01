# Colour trainer: flow

## Steps

1. **Open the tool.** Route `/create/studio/colour-trainer`. The server page reads the person's studio results and draws the first colours. See Page 1.
2. **Choose a mode.** The control "Practise" offers "Match a colour" (the default) and "Find the opposite".
3. **Match a colour (branch A).**
   1. A target swatch and a "Yours" swatch appear. "Yours" starts at hue 180, saturation 50, lightness 50.
   2. Move the three sliders until "Yours" looks like the target. Each move updates the "Yours" swatch at once.
   3. Press "Check my match". The score out of 100 appears with a closeness word, and three feedback lines appear, one per slider.
   4. The check is saved once (activity `colour.match`, score out of 100).
   5. The sliders lock. "Next colour" gives a new target and resets the sliders to the start values. "Reset sliders" is available only before the check.
4. **Find the opposite (branch B).**
   1. A start swatch and four option swatches appear. The question is "Which colour sits opposite this one on the colour wheel?"
   2. Press one option. That answer is saved at once (activity `colour.opposite`, 1 for right or 0 for wrong, out of 1). The right option is marked, and the answer text appears.
   3. "Skip" (before an answer) moves to a new colour without saving. After an answer, the same button reads "Next colour" and gives a new round.
5. **Read the progress panel.** On wide screens it sits beside the drill; on narrow screens it sits below it. It shows today's checks and the last 7 days for each mode, or an example when there is no result yet.
6. **Leave.** The back link goes to Drawing and art. Nothing is saved by leaving.

## Page 1: Colour trainer

**Identity**

- **Route**: `/create/studio/colour-trainer`.
- **Source files**: `webui/src/app/(authenticated)/create/studio/colour-trainer/page.tsx` (server component). The screen is `webui/src/features/gym/studio/components/ColourTrainer.tsx` (client component).
- **Route group folder**: `(authenticated)`, not part of the URL.
- **Page title**: "Colour trainer | Studio".

**Purpose**

- Train the eye to match a colour by hue, saturation, and lightness, and to find the opposite colour on the wheel.

**Layout regions**

1. Back link: "← Drawing and art".
2. Page header: icon, title, and one-line description.
3. Mode switch, labelled "Practise".
4. Drill area (one of the two modes):
   - Match: a heading sentence and a hint sentence, two swatches side by side, three sliders, the action buttons, and the result area.
   - Opposite: a question, a hint sentence, the start swatch, four option buttons in a grid, the action button, and the result area.
5. Progress panel (labelled "Your progress"): the two mode lines, or the empty example, and a failure message if one applies.

**On-screen text**

- Back link and header (`ColourTrainer.tsx`):
  - "← Drawing and art"
  - "Colour trainer"
  - "Train your eye. Your scores are saved."
- Mode switch: label "Practise"; options "Match a colour" and "Find the opposite".
- Match mode:
  - "Move the sliders until your colour looks like the target."
  - "Start with hue (the colour family), then saturation (how strong), then lightness (how light)."
  - Swatch captions: "Target" and "Yours".
  - Slider labels: "Hue (which colour)", "Saturation (how strong)", "Lightness (how light)". Each shows its value with the unit (° or %).
  - Buttons: "Check my match", "Reset sliders", and after the check "Next colour".
  - Result: "{score} out of 100. {closeness word}." The closeness words are "Almost the same" (90 or more), "Close" (75 or more), "Not far off" (50 or more), and "Quite different" (below 50).
  - Feedback lines, one per slider, from `matchFeedback`:
    - "Hue: right on (target N°, yours N°)." when within 3 units.
    - "Hue: N° past the target (...)" or "Hue: N° short of the target (...)".
    - "Saturation: N% too high (...)" or "Saturation: N% too low (...)", and the same for "Lightness".
- Opposite mode:
  - "Which colour sits opposite this one on the colour wheel?"
  - "Opposite means halfway round the wheel, 180° from the start hue."
  - Swatch caption: "Start".
  - Group label: "Your answer".
  - Option buttons: "Option 1" to "Option 4". After an answer, the right option shows "✓ " and a wrong pick shows "✗ ", and every option shows "Hue N°".
  - Button: "Skip", then "Next colour" after an answer.
  - Answer text, right: "Yes: option N is opposite. Start hue N°, opposite hue N°."
  - Answer text, wrong: "Not quite: option N is opposite (hue N°). You picked option M, hue N°."
- Progress panel (`ColourTrainer.tsx`):
  - Title "Your progress".
  - Mode lines: "Match a colour" and "Find the opposite". Each line has "Today: N check(s), N% on average." or "No checks today yet.", and one of "Last 7 days: N%." (with "The 7 days before: N%." when there is older data), "Nothing yet this week. The week before: N%.", or "No results in the last two weeks."
  - Empty title "No scores yet" with the example "Check one match. For example, a score of 90 means the two colours look almost the same. Each check is saved here."
  - Failure: "Your last result was not saved. You can keep practising."
  - History failure: "Your earlier results could not be loaded."

**States**

- **Empty**: no saved checks. The progress panel shows "No scores yet" and its example. The drill works at once.
- **Loading**: no separate loading screen. The server reads the history before the page draws.
- **Error (history)**: "Your earlier results could not be loaded." The drill still works.
- **Error (save)**: the round stays on screen, and the progress panel shows "Your last result was not saved. You can keep practising." The next successful save clears it.
- **Success (match)**: the score line, the closeness word, the three feedback lines, the locked sliders, and "Next colour".
- **Success (opposite)**: the right option marked with "✓", the answer sentence, and "Next colour".

**Actions**

- **Mode switch**: changes the mode and discards the round in the mode being left. No confirmation.
- **Slider move**: changes the guess. Nothing is saved.
- **Check my match**: scores the match and saves one result. No confirmation; it saves and does not remove anything.
- **Reset sliders**: returns the sliders to 180, 50, 50. Nothing saved.
- **Next colour** (match): new target, sliders reset. Nothing saved.
- **Option buttons**: pick an answer and save one result. They are locked after the first pick.
- **Skip** or **Next colour** (opposite): a new round. Nothing saved for Skip.
- **← Drawing and art**: leaves the tool. Nothing saved.

**Data on this page**

- Each check or answer writes one practice-log entry and one activity-log entry. See `data.md`.
