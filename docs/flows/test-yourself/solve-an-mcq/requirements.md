# Solve an MCQ: requirements

Status meanings: **Built** (the code does it, read in source); **Partial** (part is in the code); **Not built**; **Unknown** (the code does not settle it). Nothing was run in a browser.

## Functional requirements

- **SOLVE-AN-MCQ-FR-01** (Built): The person can solve a typed or pasted MCQ with 2 to 6 options.
  - Acceptance: with a question and options A to D filled in, "Solve the Question" shows "Solution", "Correct option: X" and a reasoning text.
  - Source: `SolverFormSchema` in `webui/src/features/practice/testing-portal/types/index.ts`; `solveMcqAction` in `actions/solveMcq.ts`; `SolverResult.tsx`.
- **SOLVE-AN-MCQ-FR-02** (Built): A whole pasted question is split into its question text and options.
  - Acceptance: pasting "Which method is safe?" followed by "A) POST" and "B) GET" fills the question and two option fields, and sets the option count.
  - Source: `lib/parseMcq.ts`; paste handler in `SolverForm.tsx` (`fillFrom`).
- **SOLVE-AN-MCQ-FR-03** (Built): A screenshot can be used in place of typed text.
  - Acceptance: with an image attached and the question empty, the form sends and the model reads the image. The text "Paste or type the question" is not shown.
  - Source: `SolverFormSchema` (`has_image` branch); `readImageInput` in `lib/image.ts`; `FileUploadField`.
- **SOLVE-AN-MCQ-FR-04** (Built): The person can guess an option first, and the result says whether it was right.
  - Acceptance: tap "B" as a guess, solve: the line "You picked B. That is correct." or "You picked B. The correct option is C." appears.
  - Source: `SolverOptionRow.tsx`; `SolverResult.tsx`.
- **SOLVE-AN-MCQ-FR-05** (Built): The correct option and the person's wrong pick are marked on the option rows.
  - Acceptance: after a solve, the correct row shows a green check with the hidden words "Correct answer"; a wrong pick shows a red cross with "Your pick, not correct".
  - Source: `lib/option-marks.ts`; `SolverOptionRow.tsx`.
- **SOLVE-AN-MCQ-FR-06** (Built): The reasoning is written before the chosen option, so the option cannot come first.
  - Acceptance: the output schema lists `reasoning` before `correct_option`, and the ordering rule rejects a number or verdict that comes before the reasoning.
  - Source: `solverOutput` and `SOLVER_ORDER_RULE` in `lib/generation.ts`; `runStructured` in `webui/src/features/ai/lib/structured.ts`.
- **SOLVE-AN-MCQ-FR-07** (Built): The person can solve again.
  - Acceptance: "Regenerate" in the result actions runs the solver again with the current inputs and replaces the result.
  - Source: `SolverForm.tsx` (`onRegenerate`); `webui/src/features/learning/explainer/components/ResultActions.tsx`.
- **SOLVE-AN-MCQ-FR-08** (Built): Starting a new question clears everything, with two taps.
  - Acceptance: "Next question" changes to "Clear and start new" on the second look; the second tap clears the question, options, guess, screenshot and result.
  - Source: `SolverResult.tsx` (`confirmNext`); `SolverForm.tsx` (`startNext`).
- **SOLVE-AN-MCQ-FR-09** (Built): Options can be added and removed, from 2 to 6.
  - Acceptance: "Add option" is disabled at 6; "Remove option X" is disabled at 2, and removing clears that option's text and any guess on it.
  - Source: `SolverForm.tsx` (`setCount`, the two buttons).
- **SOLVE-AN-MCQ-FR-10** (Built): Screenshots are checked before they are sent.
  - Acceptance: a non-image file gives "File must be an image."; a file over 8 MB gives "The image is too large. Use an image under 8 MB.".
  - Source: `lib/image.ts`.
- **SOLVE-AN-MCQ-FR-11** (Built): Screenshots are not saved between visits.
  - Acceptance: after a reload, the screenshot is gone and the hint "Not saved between visits." is visible with the field.
  - Source: `SolverForm.tsx` (`file` state, not in defaults); `FileUploadField` hint.
- **SOLVE-AN-MCQ-FR-12** (Built): Inputs and results are kept in a session and survive a refresh.
  - Acceptance: solve a question, reload, and the question, options, guess and solution are still shown.
  - Source: `usePersistedForm.ts`; `webui/src/features/sessions/lib/session-repo.ts`.
- **SOLVE-AN-MCQ-FR-13** (Built): Errors are shown next to the button, and the inputs are kept.
  - Acceptance: a failed solve shows a red alert under "Solve the Question" and the typed text remains.
  - Source: `FormActions.tsx` (`role="alert"`); `useToolRequest.ts`.
- **SOLVE-AN-MCQ-FR-14** (Built): The output is labelled AI-generated, and the data sent is stated.
  - Acceptance: "AI-generated. Check important facts before you rely on them." shows with the result; the data note shows above the button.
  - Source: `components/AiNotice.tsx`; `SolverForm.tsx` (`AiDataNote`).
- **SOLVE-AN-MCQ-FR-15** (Built): The solution can be copied or downloaded.
  - Acceptance: "Copy" puts the correct option and reasoning on the clipboard; "Download" saves `mcq-solution.md`.
  - Source: `SolverResult.tsx` (`getText`); `ResultActions.tsx`.

## Non-functional requirements

- **SOLVE-AN-MCQ-NFR-01** (Built): Touch targets are at least 44 pixels on phones and on tablets and landscape phones.
  - Acceptance: the guess buttons are 44 pixels square on phones (`size-11`), and buttons meet `min-h-11` at tablet widths.
  - Source: `SolverOptionRow.tsx` (`size-11 lg:size-9`); `layout.tsx` (`TOUCH_SIZES`).
- **SOLVE-AN-MCQ-NFR-02** (Built): Field text is 16 pixels on phones and tablets, so the phone does not zoom on focus.
  - Source: `layout.tsx`.
- **SOLVE-AN-MCQ-NFR-03** (Built): Result and error changes are announced.
  - Acceptance: busy text uses `role="status"`; errors use `role="alert"`; marks have hidden text.
  - Source: `ExplainerPageShell.tsx`; `FormActions.tsx`; `SolverOptionRow.tsx`.
- **SOLVE-AN-MCQ-NFR-04** (Built): The model key and the model call stay on the server.
  - Source: `lib/generation.ts` (`import "server-only"`); `lib/image.ts` (`import "server-only"`).
- **SOLVE-AN-MCQ-NFR-05** (Partial): Retention of saved inputs and solutions.
  - Acceptance: data stays until deleted; the cap is 100 sessions per tool. No time limit was found (Unknown).
  - Source: `webui/src/features/sessions/lib/session-repo.ts`.
- **SOLVE-AN-MCQ-NFR-06** (Unknown): Accepted image types. The file picker offers PNG, JPEG and WebP; the server accepts any type beginning with `image/`. Whether other types work with the model was not tested.
  - Source: `FileUploadField.tsx` (`accept`); `lib/image.ts`.
