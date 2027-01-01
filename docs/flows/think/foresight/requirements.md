# Foresight Trainer: requirements

Status meanings: Built (the code does it), Partial (part is done), Not built (asked for but absent), Unknown (checked by reading only, not run).

## Functional

- **FOR-FR-01** (Built): The learner can start a scenario from set-up settings, with Random as the default for each setting.
  - Acceptance: press "Start scenario" with defaults; a scene and options appear; the role, skill, setting, difficulty, and stakes show in the scenario summary.
  - Source: `webui/src/features/practice/foresight-trainer/actions/index.ts` (`startForesightAction`), `components/SetupForm.tsx`, `lib/options.ts`.

- **FOR-FR-02** (Built): The learner's own choice of setting is kept exactly; the model's pick is used only for Random.
  - Acceptance: choose "Hospital" and keep the rest Random; the scenario record shows "hospital" as the setting.
  - Source: `actions/index.ts` (the `role`, `theme`, `setting`, `difficulty`, `stakes` assignment).

- **FOR-FR-03** (Built): The learner can pick a scene count of 3, 5, 7, or 10, or Random (3 to 6).
  - Acceptance: choose "5 scenes"; the report and the scene rail show five scenes.
  - Source: `actions/index.ts` (`sceneCount`), `lib/options.ts` (`sceneCountOptions`).

- **FOR-FR-04** (Built): The learner can choose an option or write their own, and must give a reason before committing.
  - Acceptance: with no option and no own option, the page shows "Pick an option, or write your own, to continue."; with no reasoning, it shows "Add your reasoning to continue."
  - Source: `lib/session.ts` (`missingForCommit`), `actions/index.ts` (`resolveChoice`).

- **FOR-FR-05** (Built): "Check my thinking first" gives coach feedback without moving the story.
  - Acceptance: press the button; a review appears; the scene number and options do not change.
  - Source: `actions/index.ts` (`reviewDraftAction`), `ForesightTrainerPage.tsx` (`handleReview`).

- **FOR-FR-06** (Built): Committing locks the choice and gives consequences, and a next scene until the last scene.
  - Acceptance: tap "Commit decision" twice; the reality check lists immediate and delayed effects; the next scene appears, or "Write my report" shows after the last scene.
  - Source: `actions/index.ts` (`decideAction`), `components/results/RealityCheck.tsx`.

- **FOR-FR-07** (Built): The coach scores five dimensions, 0 to 10 each, with an overall average.
  - Acceptance: the feedback shows "Foresight", "Empathy", "Creativity", "Risk awareness", "Reasoning quality".
  - Source: `types/index.ts` (`ScoresSchema`), `lib/progress.ts` (`overallOf`).

- **FOR-FR-08** (Built): The learner ticks which consequences they saw coming, and the app shows a share.
  - Acceptance: tick one effect; "You saw 1 of 3 coming" shows; the progress panel's "Seen coming" shows a percentage after a finished scenario.
  - Source: `lib/forecast.ts`, `components/results/RealityCheck.tsx`, `ForesightProgress.tsx`.

- **FOR-FR-09** (Built): A final report is written after the last commit, and it can be retried when it fails.
  - Acceptance: after the last commit, "Write my report" shows; on failure the feedback is kept and "Write my report" retries.
  - Source: `actions/index.ts` (`reportAction`), `components/results/ForesightReport.tsx`.

- **FOR-FR-10** (Built): Finished scenarios are listed on this device, with average score and a "Practise this" shortcut.
  - Acceptance: finish a scenario; it appears under "Recent"; "Practise this" starts a new scenario with "Train this weak spot: {focus}" in the custom instructions.
  - Source: `components/ForesightProgress.tsx`, `ForesightTrainerPage.tsx` (`handlePractiseFocus`).

- **FOR-FR-11** (Built): Clearing finished scenarios needs a confirmation.
  - Acceptance: press "Clear finished scenarios"; the browser asks the question that names the count; cancel keeps the list.
  - Source: `ForesightTrainerPage.tsx` (`handleClearProgress`).

- **FOR-FR-12** (Partial): The open scenario survives a reload.
  - Acceptance: start a scenario, reload; the scene returns. Not run in a browser; the mechanism is the saved session hook. A draft in progress is expected to return from the same store.
  - Source: `usePersistedState` with key `practice.foresight-trainer.session.v3`.

- **FOR-FR-13** (Built): The learner can rate the coach's review as helpful or not.
  - Acceptance: press "Helpful" or "Not helpful"; the rating is kept until a new review arrives.
  - Source: `components/results/ForesightFeedbackPanel.tsx`, `ForesightTrainerPage.tsx` (`handleRate`).

- **FOR-FR-14** (Built): Late replies for an old scene are dropped.
  - Acceptance: start a review, move on to another scene before it ends; the old review does not appear.
  - Source: `ForesightTrainerPage.tsx` (comment on the review tag).

- **FOR-FR-15** (Unknown): Transcript export (Markdown) is available to the learner.
  - Acceptance: a download or copy control for the transcript exists. The function exists (`transcriptMarkdown`), but the control was not found in the page read.
  - Source: `lib/session.ts` (`transcriptMarkdown`), `lib/export.test.ts`.

## Non-functional

- **FOR-NFR-01** (Built, code only): AI call output is checked against a schema, and reasoning fields come before scores.
  - Acceptance: a reply with missing fields is refused with an error message; the order rule is applied.
  - Source: `lib/schemas.ts` (`REVIEW_ORDER_RULE`, `DECISION_ORDER_RULE`), `webui/src/features/ai/lib/structured.ts`.

- **FOR-NFR-02** (Built, code only): Model calls are made only on the server.
  - Acceptance: `lib/generate.ts` imports `server-only`.
  - Source: `webui/src/features/practice/foresight-trainer/lib/generate.ts`.

- **FOR-NFR-03** (Unknown): Retention of finished scenarios and transcripts on this device.
  - Acceptance: a written rule exists. None was found.
  - Source: `ForesightTrainerPage.tsx` (`HISTORY_KEY`).

- **FOR-NFR-04** (Built, code only): Personal text is limited in length.
  - Acceptance: the situation text is 600 characters at most; custom instructions 800 characters at most.
  - Source: `types/index.ts` (`ScenarioFormSchema`, `CUSTOM_INSTRUCTIONS_MAX`).

- **FOR-NFR-05** (Unknown): Language. The interface is English only.
  - Acceptance: not tested.
  - Source: `ForesightTrainerPage.tsx` and components.
