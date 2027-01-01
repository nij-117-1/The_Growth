# Observation Trainer: requirements

Status meanings: Built (the code does it), Partial (part is done), Not built (asked for but absent), Unknown (checked by reading only, not run).

## Functional

- **OBS-FR-01** (Built): The learner can upload an image to observe.
  - Acceptance: choose a PNG, JPEG, or WebP file in "Image to observe"; the picture shows in the image area.
  - Source: `webui/src/features/practice/observation-trainer/components/ImagePicker.tsx`, `lib/image.ts`.

- **OBS-FR-02** (Built): The learner can get a random scene from the web.
  - Acceptance: press "Give me a random scene"; an openly licensed picture loads with its credit line.
  - Source: `lib/load-image.ts` (ten search phrases), `actions/image-search.ts`.

- **OBS-FR-03** (Built): The learner can search openly licensed web images and use a result.
  - Acceptance: type two or more characters under "Search the web for an image", press Enter or the search button, choose a result; the picture loads and the credit shows "Openverse · {license}".
  - Source: `components/ImageSearchPanel.tsx`, `lib/openverse.ts`, `types/index.ts` (search query 2 to 120 characters).

- **OBS-FR-04** (Built): Score my report returns a score out of 10, a rating, and feedback.
  - Acceptance: write a note, press "Score my report"; a result shows the score as "N" over 10 with a rating from Beginner, Intermediate, Advanced, Expert.
  - Source: `actions/train.ts`, `lib/schema.ts`, `components/results/ObservationTrainerResult.tsx`.

- **OBS-FR-05** (Built): A score needs at least one note and a picture.
  - Acceptance: press "Score my report" with empty notes; the page shows "Write at least one thing you noticed." and sends nothing. With no picture, it shows "Choose an image to observe first."
  - Source: `ObservationTrainerPage.tsx` (submit handler).

- **OBS-FR-06** (Built): A timed look hides the picture when time ends.
  - Acceptance: choose 15s, press "Score my report"; the countdown shows "{n}s left. Look carefully." and then "Time is up. Write down everything you remember."
  - Source: `components/ImageStage.tsx`, `LOOK_TIMES` in `ObservationTrainerPage.tsx`.

- **OBS-FR-07** (Built): Scan-lens buttons start a labelled note line.
  - Acceptance: press "People"; a line "People: " appears and the cursor sits at its end. Pressing it again for the same lens reuses the line.
  - Source: `lib/training.ts` (`addLensLine`), `components/LensBar.tsx`.

- **OBS-FR-08** (Built): The learner can choose whether missed details are revealed.
  - Acceptance: untick "Show me the details I missed" and score; the result has no missed-details section.
  - Source: `actions/train.ts` (`reveal_hidden`), `ObservationTrainerPage.tsx`.

- **OBS-FR-09** (Built): The learner marks each missed detail as seen or not seen.
  - Acceptance: after a reveal, press "I see it now" or "I can't find it" for a detail; the choice stays after a reload of the same result.
  - Source: `components/results/SecondLook.tsx`, `ObservationTrainerPage.tsx` (`markDetail`). Reload persistence: Partial, see OBS-FR-12.

- **OBS-FR-10** (Built): Blind spots are shown when a kind of detail is missed in two or more of the recent rounds.
  - Acceptance: score two pictures both missing "light and colour"; "Your blind spots" lists it with "missed in 2 of your last 2 rounds".
  - Source: `lib/training.ts` (`blindSpots`), `ObservationTrainerResult.tsx`.

- **OBS-FR-11** (Built): The coach chat gives hints and answers each message.
  - Acceptance: press "Start coaching chat", send a note; a coach reply appears. "Give me a hint" returns a hint and does not give the answer.
  - Source: `actions/coach.ts`, `components/CoachPanel.tsx`, `lib/prompts.ts`.

- **OBS-FR-12** (Partial): The latest score and the form survive a page reload.
  - Acceptance: score, reload the page; the form and result return. Not verified for a reload during coach chat.
  - Source: `usePersistedForm` (saved form and result), `ObservationTrainerPage.tsx`. Coach chat is in page memory only, so it is not kept (Not built for that part).

- **OBS-FR-13** (Built): The coach chat can be scored.
  - Acceptance: press "Score my observations" after a chat; the same result as a score appears.
  - Source: `ObservationTrainerPage.tsx` (`scoreCoachChat`).

- **OBS-FR-14** (Built): The app says that the output is AI-generated and what data is sent.
  - Acceptance: the note under the submit button reads "The image and your report are sent to your AI model. The score is AI-generated." (or the coach version).
  - Source: `ObservationTrainerPage.tsx` (`FormActions` note), `ObservationTrainerResult.tsx` ("AI-generated estimate. Check it against the image.").

- **OBS-FR-15** (Built): A learner can re-score the same picture after editing the notes without creating a new round.
  - Acceptance: press "Edit my report", change the notes, score again; the history keeps one entry for that picture.
  - Source: `lib/training.ts` (`addRound`), `ObservationTrainerPage.tsx` (`samePicture`).

## Non-functional

- **OBS-NFR-01** (Built, code only): Touch targets are at least 44 pixels on phones, and the text is at least 16 pixels in fields.
  - Acceptance: the buttons and inputs carry the 44-pixel class on phones and the layout keeps 16-pixel field text.
  - Source: `webui/src/app/(authenticated)/think/layout.tsx`, `ObservationTrainerPage.tsx` (`min-h-11`).

- **OBS-NFR-02** (Built, code only): Errors and progress are announced to screen readers.
  - Acceptance: errors use role "alert"; progress uses role "status".
  - Source: `ObservationTrainerPage.tsx`, `CoachPanel.tsx`.

- **OBS-NFR-03** (Unknown): Retention period for the saved sessions and history.
  - Acceptance: a written rule exists. None was found in this app; the history is capped at 10 rounds.
  - Source: `lib/training.ts` (`ROUND_LIMIT`).

- **OBS-NFR-04** (Built, code only): Image size and type limits for web images.
  - Acceptance: a web image over 8 MB or not JPEG, PNG, or WebP is refused.
  - Source: `lib/openverse.ts` (`MAX_IMAGE_BYTES`, `ALLOWED_IMAGE_TYPES`).

- **OBS-NFR-05** (Unknown): Language. The interface text is English only; no translation keys were found in this app.
  - Acceptance: not tested.
  - Source: `ObservationTrainerPage.tsx` and related components (text in code).
