# Solve an MCQ: flow

One route, `/test-yourself/solve-mcq`. The steps below are in the order a person meets them.

## Steps

1. **Open the app**. The page opens on the session list for this tool (heading "Your MCQ solve sessions").
   - Branch: with no sessions, the list says "No sessions yet. Start a new one to begin."
   - Branch: "Continue" opens a session; "New session" creates one.
2. **Enter the question** (page 1). Either paste the whole question (it is split into the fields), type it, or attach a screenshot.
   - Branch: paste only works when the text has at least two labelled options (see `lib/parseMcq.ts`). Otherwise the paste goes into the box as plain text.
3. **Optionally guess** one option by tapping its letter.
4. **Press "Solve the Question"**.
   - Branch: validation messages stop the request.
   - Branch: while running, the busy banner shows, and "Stop waiting" is available.
5. **Read the solution** (page 2). It shows the correct option and the reasoning. If a guess was made, it says whether it was right.
6. **Next question** (two taps) clears everything for a new question.

---

## Page 1: Form (and empty result)

**Identity**

- Route: `/test-yourself/solve-mcq`.
- Source: `webui/src/app/(authenticated)/test-yourself/solve-mcq/page.tsx` (server component) renders `webui/src/features/practice/testing-portal/components/forms/SolverForm.tsx` (client component) inside `ToolSessions`.
- Route group: `(authenticated)` and `test-yourself` are folders. The real URL is `/test-yourself/solve-mcq`.

**Purpose**: collect one question, its options and an optional guess, and ask the model for the correct option.

**Layout regions**

1. Page heading and description (from the shell).
2. Draft status and controls in the header.
3. The form column: the example box (only when empty), the Question box, the Options list with the add and remove buttons, the screenshot panel, the context panel, the data note, and the submit row.
4. The result column: the empty state, or the solution (page 2).

**On-screen text**

- Heading: "Solve an MCQ" (`SolverForm.tsx`, prop `title`; `page.tsx`, `SetPageTitle`).
- Description: "Stuck on a question? Paste it, guess if you like, and learn which option is right and why the others are not." (`SolverForm.tsx`).
- Session list: heading "Your MCQ solve sessions", description "Paste an existing multiple-choice question and get the correct option with the reasoning." (from `page.tsx` metadata).
- Example box (shown only while the question is empty and there is no result):
  - Heading: "Start with an example".
  - Three buttons, each showing the first line of an example: "What is the primary function of the mitochondria?", "Which HTTP method is safe and idempotent for reading data?", "Which sorting algorithm has an average time of O(n log n)?". A click fills the whole form, and the person still presses "Solve the Question".
- Question field:
  - Label: "Question".
  - Placeholder: begins "Paste the whole thing here:".
  - Hint: "Paste the question with its A) B) C) options and the fields below fill themselves."
- Options:
  - Heading: "Options".
  - Hint: "Tap a letter to guess first. The answer then shows if you were right."
  - Each row: a guess button with the letter (title "Guess A"; when picked, title "Your guess is A. Press to clear."), and a text field labelled "Option A", and so on.
  - Buttons: "Add option" (disabled at six options) and "Remove option F" (the last letter in use; disabled at two).
- Screenshot panel (folded): summary "Or use a screenshot or photo"; when a file is attached, "Screenshot attached: {file name}". Inside: label "Screenshot (optional)", hint "With an image you can leave the fields empty. Not saved between visits.", picker text "Choose an image", "Take a photo, pick from your library, or drop a file here". Icon buttons: "Choose a different file", "Remove selected file".
- Context panel (folded): summary "no context" when empty, otherwise the text. Inside: label "Context (optional)", placeholder "e.g. High School Biology Quiz".
- Data note: "The question, the options, the context and any screenshot you attach are sent to an AI model to work out the answer. Leave out personal or confidential information."
- Submit: "Solve the Question". While running: "Analyzing options…".
- Note: the form's hint for multi-line fields: press Ctrl or Cmd with Enter to run (`FormActions.tsx`).
- Validation messages (`types/index.ts`):
  - "Paste or type the question" (when no image is attached and the question is empty).
  - "Option A is required" (one per letter in use that is empty).
  - "Pick one of the options listed" (a guess that is not one of the letters in use).
  - "Use 2000 characters or fewer." (question).
  - "Use 500 characters or fewer." (context, and each option).
- Empty result (`EmptyResult`): title "No analysis yet"; text "Fill in the question and its options, then press Solve. The correct option and the reasoning appear here."
- Draft status: as in the MCQ Generator (`DraftStatus.tsx`).

**States**

- **Empty**: the example box and the empty result.
- **Loading**: busy banner "Analyzing the options. This can take a few seconds. Your question is kept.", "Stop waiting" button. After stopping: "Stopped waiting. The server may still finish, and nothing new is shown."
- **Error**: a red alert under the submit button, with the error text. Inputs are kept. Screenshot errors: "Attach the screenshot again, or type the question and options.", "File must be an image.", "The image is too large. Use an image under 8 MB."
- **Success**: the solution replaces the empty result (page 2).

**Actions**

- Letter button (guess): picks that option; press again to clear. Undo: press again.
- "Add option" and "Remove option X": change how many options are used. Removing clears the text of the removed option and any guess on it.
- "Solve the Question": validates, then solves. Undo: none; a new solve replaces the result.
- Example buttons: fill the form. Undo: edit the fields.
- Screenshot "Choose a different file" and "Remove selected file": change the attached file. The file is not saved between visits.
- Draft controls: "Reset to defaults" (two taps) and "Clear this MCQ solve" (two taps, in a session).

**Data on this page**: see `data.md`.

---

## Page 2: Solution

**Identity**

- Same route. The solution replaces the empty result on the same page.
- Source: `webui/src/features/practice/testing-portal/components/results/SolverResult.tsx`; option marks from `webui/src/features/practice/testing-portal/components/forms/SolverOptionRow.tsx`.
- Client components.

**Purpose**: show the correct option and the reasoning, and say whether the guess was right.

**Layout regions**

1. Heading row: "Solution", the correct option badge, and the option's text.
2. The guess feedback line (when a guess was made).
3. The reasoning.
4. The AI label and the result actions.
5. The "Next question" row.

**On-screen text**

- Heading: "Solution".
- Badge: "Correct option: X" (X is a letter) and, if the option text is known, that text.
- Guess feedback, right: "You picked X. That is correct."
- Guess feedback, wrong: "You picked X. The correct option is Y."
- Option marks (after a solve): a green check for the correct option, with the hidden words "Correct answer"; a red cross for the person's wrong pick, with "Your pick, not correct".
- AI label: "AI-generated. Check important facts before you rely on them."
- Result actions: "Copy", "Copied", "Download", "Regenerate".
- Next row: "Done with this one?" and the button "Next question". After the first tap: text "This clears the question and options. Press again to start a new question." and button "Clear and start new".

**States**

- **Solved, no guess**: the badge and the reasoning. No guess line.
- **Solved, guess right or wrong**: the guess line as above.
- **Regenerating**: the "Regenerate" button is disabled while the solver runs.

**Actions**

- "Copy": copies the solution text. "Download": saves `mcq-solution.md`. No data change.
- "Regenerate": runs the solver again with the current inputs. Replaces the result.
- "Next question" then "Clear and start new": clears the form, the guess, the result and the screenshot. Undo: none; the previous question is gone.

**Data on this page**: see `data.md`.
