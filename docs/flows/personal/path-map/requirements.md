# Path map: requirements

Status key: **Built**, **Partial**, **Not built**, **Unknown**.

## Functional

- **PATH-MAP-FR-01: Set up a path.** Built.
  - Acceptance: with goal and field filled, "Use a starter template (no AI)" creates a path with stages and makes it active. With no goal or field the form shows "Add your goal and your field first."
  - Source: `components/SetupForm.tsx`, `actions.ts` (`createPathAction`), `lib/templates.ts`.
- **PATH-MAP-FR-02: Draft stages with AI.** Built.
  - Acceptance: "Draft my path with AI" creates a path marked as an AI draft, with stages from a model answer through a forced tool call. If no search results exist, a warning toast is shown and the draft has no sources.
  - Source: `lib/draft.ts`, `components/SetupForm.tsx`, `components/MapView.tsx`.
- **PATH-MAP-FR-03: Confirm or change an AI draft.** Built.
  - Acceptance: the banner stays until "This looks right" (clears the flag) or until the person changes the stages.
  - Source: `MapView.tsx`, `actions.ts` (`confirmPathAction`).
- **PATH-MAP-FR-04: Limit of 10 paths.** Built.
  - Acceptance: an eleventh path is refused with "You can keep 10 paths. Delete one you no longer need first."
  - Source: `actions.ts` (`TOO_MANY`), `lib/store.ts`.
- **PATH-MAP-FR-05: Tick checkpoints.** Built.
  - Acceptance: a checkbox or "Mark this done" saves the tick; unticking reverses it. The "Your next step" card shows the next open checkpoint.
  - Source: `MapView.tsx`, `NextStep.tsx`, `actions.ts` (`tickAction`), `lib/stages.ts` (`openCheckpoint`).
- **PATH-MAP-FR-06: Choose the current stage.** Built.
  - Acceptance: "I am at this stage now" or "Move to: {stage}" sets the stage; the stage is shown as "You are here".
  - Source: `MapView.tsx`, `NextStep.tsx`, `actions.ts` (`setStageAction`).
- **PATH-MAP-FR-07: Edit stages.** Built.
  - Acceptance: adding, renaming, reordering and removing stages and checkpoints is saved only by "Save changes". Ticks are kept for checkpoints that still exist.
  - Source: `StageEditor.tsx`, `lib/stages.ts` (`mergeEdit`, `buildStages`).
- **PATH-MAP-FR-08: Edit goal and details.** Built.
  - Acceptance: "Save details" saves goal, field, type, country and hours; a missing goal or field is refused.
  - Source: `MapView.tsx` (`DetailsForm`), `DetailFields.tsx`, `actions.ts` (`saveDetailsAction`).
- **PATH-MAP-FR-09: Draft again.** Built.
  - Acceptance: "Draft again" (two taps) replaces all stages with a new draft; ticks stay only where the wording is the same.
  - Source: `MapView.tsx` (`Redraft`), `actions.ts` (`redraftPathAction`), `lib/stages.ts` (`buildStages`).
- **PATH-MAP-FR-10: Switch and add paths.** Built.
  - Acceptance: a path button makes that path active; "New path" opens the setup form.
  - Source: `MapView.tsx`, `actions.ts` (`switchPathAction`).
- **PATH-MAP-FR-11: Delete a path with its related data.** Built.
  - Acceptance: a two-tap confirm names the goal and the related data; the path and its coach access, scores, today marks, saved items and known entries are removed.
  - Source: `MapView.tsx`, `actions.ts` (`deletePathAction`), `lib/cleanup.ts`.
- **PATH-MAP-FR-12: Sources shown.** Built.
  - Acceptance: cited sources are listed as links that open in a new tab; none are invented by the app.
  - Source: `MapView.tsx`, `lib/draft.ts`.
- **PATH-MAP-FR-13: Safety and country notes.** Built.
  - Acceptance: the field type's safety note is shown on setup and in the sources panel; money goals also show the money note.
  - Source: `webui/src/features/path/types.ts` (`PACKS`), `MapView.tsx`, `features/money/lib/topics.ts`.

## Non-functional

- **PATH-MAP-NFR-01: Privacy notice before AI.** Built.
  - Acceptance: the setup form says what goes to the model and to web search before the person submits.
  - Source: `components/SetupForm.tsx`, `components/MapView.tsx` (`Redraft`).
- **PATH-MAP-NFR-02: AI fails safely.** Partial.
  - Acceptance: a failed model step saves nothing and shows the message; a failed search produces a draft with no sources and a warning. Not run; read from code.
  - Source: `lib/draft.ts`, `components/SetupForm.tsx`. Partial because the model's error text and retry were not traced in full.
- **PATH-MAP-NFR-03: Accessibility.** Built.
  - Acceptance: progress has labelled progressbar values; the two-tap button announces its confirm text; errors use `role="alert"`.
  - Source: `NextStep.tsx`, `TwoTapButton.tsx`, `MapView.tsx`.
- **PATH-MAP-NFR-04: Owner only.** Built.
  - Acceptance: every action and page takes the owner from the session.
  - Source: `actions.ts`, `page.tsx` files.
- **PATH-MAP-NFR-05: Long AI work.** Built.
  - Acceptance: the pages set `maxDuration` to 300 seconds, and the form shows a working line while the draft runs.
  - Source: `path/map/page.tsx`, `path/map/new/page.tsx`, `SetupForm.tsx`.

## Open questions

- Draft quality, source checks, and the search budget of 25 seconds were not run.
- The model provider and search endpoint were not traced beyond function names.
- Whether an AI draft is kept if the person leaves during the wait is not traced.
