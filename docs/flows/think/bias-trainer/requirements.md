# Bias Trainer: requirements

Status meanings: Built (in the code), Partial (in the code with a known gap), Not built, Unknown (not confirmed in the code).

## Functional

- **BIAS-FR-01**: The person enters a field of interest and gets an AI scenario for it.
  - Status: Built.
  - Acceptance check: type "Trading", press "Give me a scenario"; the situation heading "The situation" and the label "AI-generated" show.
  - Source: `BiasInoculatorPage.tsx`; `actions/generate.ts`.
- **BIAS-FR-02**: The person can choose one of five biases, or "Surprise me" to hide it.
  - Status: Built.
  - Acceptance check: choose "Sunk cost"; the caption reads "Training: Sunk cost". Choose "Surprise me"; the legend "Which bias is at play? (optional)" appears on the answer stage, before the reveal.
  - Source: `BiasInoculatorPage.tsx`; `types/index.ts`.
- **BIAS-FR-03**: The explanation is not shown before the person answers or chooses to skip.
  - Status: Built.
  - Acceptance check: the answer stage shows "The situation" and the answer box, and not "The pull of the trap", until "Lock in and reveal" or "Reveal without answering" is pressed.
  - Source: `BiasInoculatorPage.tsx` (stage logic).
- **BIAS-FR-04**: A gut answer is required before it is locked in.
  - Status: Built.
  - Acceptance check: press "Lock in and reveal" with an empty answer; the alert "Write your answer first, even a few words." shows and nothing is saved.
  - Source: `BiasInoculatorPage.tsx` (`lockIn`).
- **BIAS-FR-05**: The person judges whether the trap pulled their answer, and the verdict is saved.
  - Status: Built.
  - Acceptance check: press "Yes, it got me"; the status line reads "Added to your record."; the record row shows "Got me".
  - Source: `BiasInoculatorResult.tsx`; `BiasRecord.tsx`.
- **BIAS-FR-06**: The record shows how often each bias was seen through.
  - Status: Built.
  - Acceptance check: save two rounds of one bias, one judged "Saw through"; the row reads "saw through 1 of 2".
  - Source: `lib/record.ts` (`tallyByBias`); `BiasRecord.tsx`.
- **BIAS-FR-07**: The app suggests the bias to practise next.
  - Status: Built.
  - Acceptance check: after one round, the hint under the choices reads " Worth practising next: {bias}." for a bias not yet tried.
  - Source: `lib/record.ts` (`suggestNext`); `BiasInoculatorPage.tsx`.
- **BIAS-FR-08**: A past round can be reopened for review and deleted.
  - Status: Built.
  - Acceptance check: open a past row; the revealed view shows with "Back to training". Delete needs two taps; the second tap removes the row.
  - Source: `BiasRecord.tsx`; `actions/record.ts` (`deleteBiasRoundAction`).
- **BIAS-FR-09**: Written examples work with no AI and send nothing to the model.
  - Status: Built.
  - Acceptance check: press "Play a written example"; the caption reads "Written example"; the network request list shows no model call.
  - Source: `lib/examples.ts`; `BiasInoculatorPage.tsx` (`openExample`).
- **BIAS-FR-10**: A failed AI scenario offers a written example instead.
  - Status: Built.
  - Acceptance check: with the model failing, the alert shows and "Play a written example instead" appears.
  - Source: `BiasInoculatorPage.tsx` (`failure`).
- **BIAS-FR-11**: A failed save shows an alert and can be retried.
  - Status: Built.
  - Acceptance check: with the save failing, the alert "Your round was not saved. Try again." shows and "Try saving again" appears on the revealed view.
  - Source: `BiasInoculatorPage.tsx` (`save`, `onRetrySave`).
- **BIAS-FR-12**: Rounds are kept per master subject. Other subjects' rounds are not shown.
  - Status: Built.
  - Acceptance check: save a round under one subject; switch the subject; the round does not show in the record.
  - Source: `lib/store.ts`; `lib/record.ts` (`inRecordScope`).
- **BIAS-FR-13**: The record keeps at most 100 rounds per subject.
  - Status: Built.
  - Acceptance check: save 101 rounds under one subject; the oldest round of that subject is dropped.
  - Source: `lib/record.ts` (`upsertRound`, `MAX_ROUNDS`).
- **BIAS-FR-14**: Copy and Download of a revealed round are available.
  - Status: Built (shared control). Not run in a browser here.
  - Acceptance check: press "Copy"; the label reads "Copied"; "Download" saves a text file named for the bias.
  - Source: `BiasInoculatorResult.tsx`; shared `ResultActions.tsx`.

## Non-functional

- **BIAS-NFR-01**: The AI call runs on the server with the person's own AI settings.
  - Status: Built.
  - Acceptance check: the generate action uses `getLlmForCurrentUser`; no model call is made from the browser.
  - Source: `actions/generate.ts`.
- **BIAS-NFR-02**: The app says what goes to the AI model, and that its output can be wrong.
  - Status: Built.
  - Acceptance check: the note "AI scenarios send your field of interest and the chosen bias to the AI model, and can be wrong." is on the set-up form.
  - Source: `BiasInoculatorPage.tsx`.
- **BIAS-NFR-03**: The person's answers are not sent to the model.
  - Status: Built. The generate action sends only the field and the bias.
  - Acceptance check: the generate sections list has three entries: previous scenarios text, target bias, and the field.
  - Source: `actions/generate.ts`.
- **BIAS-NFR-04**: Keyboard users can reach every control, and icon-only buttons have labels.
  - Status: Built in the code. Not run with a keyboard in a browser.
  - Acceptance check: tab through the set-up form and the record; the delete buttons announce their object.
  - Source: `BiasRecord.tsx`; `BiasInoculatorPage.tsx`.
- **BIAS-NFR-05**: Retention of rounds follows the 100-round cap per subject. Nothing else removes them.
  - Status: Built.
  - Acceptance check: see BIAS-FR-13.
  - Source: `lib/record.ts`.
