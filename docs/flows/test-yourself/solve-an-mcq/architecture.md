# Solve an MCQ: architecture

This file lists the parts of Solve an MCQ, how a request travels through them, and what leaves the server. For the whole web app, see `../../../webui/architecture.md`.

## Parts

- **Route page** (`webui/src/app/(authenticated)/test-yourself/solve-mcq/page.tsx`): server component. Sets the title "Solve an MCQ" and wraps the form in `ToolSessions` with the tool id `practice.testing-portal.solver` and the label "MCQ solve" (picker mode, so the session list opens first).
- **Section layout** (`webui/src/app/(authenticated)/test-yourself/layout.tsx`): sign-in check, subject scope, touch sizes. Shared.
- **Form** (`webui/src/features/practice/testing-portal/components/forms/SolverForm.tsx`): client component. Holds the question field, the paste splitter, the option rows, the add and remove option buttons, the screenshot field, the context field, and the result area.
- **Option rows** (`components/forms/SolverOptionRow.tsx`): one row per letter, with the guess button, the option text field, and the correct or wrong-pick mark after a solve.
- **Screenshot field**: `webui/src/features/tools/components/FileUploadField.tsx`, used inside a folded panel.
- **Result** (`components/results/SolverResult.tsx`): the solution heading, the correct option, the guess feedback, the reasoning, the AI label, the result actions and the two-tap "Next question".
- **Shared helpers**:
  - `lib/parseMcq.ts`: splits a pasted question into the question text and labelled options (recognises "A)", "A.", "A:", "(A)" and "a " labels, in order from A; returns nothing if fewer than two options are found).
  - `lib/option-marks.ts`: decides which option row shows "Correct answer" or "Your pick, not correct".
  - `lib/reasoning.ts`: turns a reasoning text that is a JSON list into a Markdown list.
  - `lib/options.ts` and `lib/image.ts`: options and the server image reader.
- **Server action** (`webui/src/features/practice/testing-portal/actions/solveMcq.ts`): validates the input, reads the screenshot if one is attached, builds the prompt sections, calls the model, and checks the output.
- **Shared generation helper** (`lib/generation.ts`, server only): holds the solver instructions, the output schema (reasoning first, then the correct option from the letters in use), and the ordering rule that the reasoning must come before the option.
- **Image reader** (`lib/image.ts`, server only): checks the file is an image and under 8 MB, and encodes it for the model.
- **Saved draft hook**: `webui/src/features/learning/explainer/hooks/usePersistedForm.ts`.
- **Session storage**: `webui/src/features/sessions/`.

## Server and browser split

- **Browser**: the form, the paste splitter, the option rows, the guess buttons, the screenshot choice, and the result. The screenshot is kept in memory only.
- **Server**: the model call, the image read, and the checks on the input and output. The server stores nothing for this app; the only saved data is the session, which the browser writes through the session actions.
- **Why it matters**: the model key is read only on the server. The screenshot is sent to the server when the person presses "Solve the Question" and is not saved.

## Request path

```text
Person presses "Solve the Question"
  → SolverForm validates the fields (SolverFormSchema, zod)
  → has_image is set from whether a file is attached
  → solveMcqAction(values, file) (server action)
      → safeParse the input
      → readImageInput (type and size check, base64 encoding)
      → letters: the options in use if at least two are typed, otherwise A to F (so an image can supply the letters)
      → generateStructured → getLlmForCurrentUser (complex tier by default)
      → model must write reasoning first, then correct_option
      → runStructured: one forced tool call "return_mcq_answer", zod check, one retry on failure
      → safeParse the output, adds user_choice from the form
  → result returned to the form
  → persisted.setResult saves the draft (form + result) to the session
  → SolverResult shows the solution; option rows show the marks
```

```text
Person presses "Regenerate" in the result
  → same path as above, with the current form values

Person presses "Clear and start new" (after "Next question")
  → persisted.resetDraft clears the form and the result
  → the screenshot is cleared in memory
```

## Connections to other apps

- **MCQ Generator**: its question card has a button "Doubt the answer? Ask AI again" that calls `solveMcqAction` with the question and its four options. The solver result is shown in the card and is not saved by this app. See `../mcqs/architecture.md`.
- **Session wrapper**: this app's session list is separate from other tools' lists.

## AI and external calls

- **What runs on the server**: `solveMcqAction`, calling the person's configured model (complex tier by default).
- **What user data is sent**: the question text, the context text, the option texts in use (A to F when only an image is given), and the screenshot if one is attached. The model receives these in labelled sections, and the screenshot as an image.
- **What comes back**: the reasoning (as text, one line per option in the instructions) and one correct option letter. The app adds the person's own guess.
- **What the person sees on failure**:
  - No model profile or rate limit: the messages listed in README, Access.
  - Screenshot missing after a visit: "Attach the screenshot again, or type the question and options."
  - File not an image: "File must be an image."
  - File over 8 MB: "The image is too large. Use an image under 8 MB."
  - Model output rejected twice: the error message from the helper is shown in a red box under the button. The inputs are kept.
- **On-screen warning**: "The question, the options, the context and any screenshot you attach are sent to an AI model to work out the answer. Leave out personal or confidential information." (`SolverForm.tsx`, `AiDataNote`).
- **eu-compliance-review applies**: the app sends typed text and any screenshot to an AI model, and saves the typed text in the person's session.
