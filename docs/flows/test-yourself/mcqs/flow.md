# MCQ Generator: flow

The MCQ Generator has one route, `/test-yourself/mcq`. A person goes through the pages below in order. Branches are shown as sub-bullets.

## Steps

1. **Open the app** at `/test-yourself/mcq`. The section layout checks the person is signed in (see README, Access).
   - If the person has no saved session yet, the page shows the session list, with "Your MCQ set sessions" as its heading.
   - Branch: a person with sessions sees the list with a "Continue" button on each row. Choosing "Continue" opens that session.
2. **Start or open a session**. "New session" creates one. The form then shows in that session, with its own saved inputs and results. Sessions are listed by name and can be renamed, duplicated or deleted from their menu.
3. **Fill the form** (page 1 below). Press "Generate MCQs".
   - Branch: if a required field is empty or too long, the form does not send. The field shows its message and the request is not made.
   - Branch: while the model works, the busy banner shows and "Stop waiting" is available (see page 1, States).
4. **Read the set** (page 2 below). Answer each question in "One by one" or "List" view.
   - Branch: "Generate more" adds questions to the same set.
   - Branch: "New set" clears the result and returns the person to the form (two taps).
5. **Finish** when every question is answered. The summary shows the score, can retry the missed questions, and names questions answered wrong while "Sure".

---

## Page 1: Form (and empty result)

**Identity**

- Route: `/test-yourself/mcq`.
- Source: `webui/src/app/(authenticated)/test-yourself/mcq/page.tsx` (server component), which renders `webui/src/features/practice/testing-portal/components/forms/McqForm.tsx` (client component), inside `ToolSessions` from `webui/src/features/sessions/components/tool-sessions.tsx`.
- Route group: `(authenticated)` and `test-yourself` are folders. The real URL is `/test-yourself/mcq`.

**Purpose**: ask for a topic and settings, and send them to the model for a set of MCQs.

**Layout regions**

1. Page heading (from the shell: the page title "MCQ Generator").
2. Description line under the heading.
3. Session status (the "Saved to your account" or "Session draft" indicator) and the draft controls, in the header.
4. The form column: Topic, Number of Questions, "More options" panel, the AI data note, and the submit row.
5. The result column: the empty state with examples, or the result (see page 2).
6. On phones: the "New query" and "View last result" buttons, which switch between the form and the result.

**On-screen text**

- Heading: "MCQ Generator" (`McqForm.tsx`, prop `title`; also `page.tsx`, `SetPageTitle`).
- Description: "Test what you really know before an interview or exam. Name a topic, answer the quiz, and see why each answer is right." (`McqForm.tsx`, prop `description`).
- Session list (before a session is open), in `session-list.tsx`:
  - Heading: "Your MCQ set sessions" (the label "MCQ set" is filled in from the page).
  - Text under it: "Generate multiple-choice questions on any topic with answers and explanations." (the page's metadata description, `mcq/page.tsx`).
  - Button: "New session".
  - Empty list: "No sessions yet. Start a new one to begin."
  - Row button: "Continue".
- Fields (`McqForm.tsx`):
  - "Topic", placeholder "e.g. Python Concurrency".
  - "Number of Questions" slider, showing "N question" or "N questions".
  - "More options" (folded panel). Its summary shows the current values, separated by " · ".
  - Inside the panel: "Question Type" (select), "Difficulty" (select), "Preparing for" (placeholder "e.g. Senior Backend Engineer Interview"), "Custom Instructions (optional)" (placeholder "e.g. Focus on GIL trade-offs."), "Past Questions" (title of a folded box), and inside it "Previously generated questions" with the placeholder "One question per line — previously generated questions to avoid repetition.".
- Question Type options: Academic, Practical, Scenario-based, Conceptual, Recall. Custom placeholder: "e.g. interactive coding" (`lib/options.ts`).
- Difficulty options: Beginner, Intermediate, Advanced, Expert. Custom placeholder: "e.g. graduate-level".
- Data note (`components/AiNotice.tsx`, `AiDataNote`): "What you enter here is sent to an AI model to create this result. Leave out personal or confidential information."
- Submit button: "Generate MCQs". While running: "Generating questions…".
- Note under the button, once a set exists (`McqForm.tsx`): "A new set replaces this one and your answers to it."
- Empty state (`EmptyResult`):
  - Title: "No questions yet".
  - Text: "Fill in the form and generate to get a fresh set of multiple choice questions."
  - Box heading: "Try a topic". Three buttons: "Python Concurrency", "Database Indexing", "HTTP Caching". A button fills the Topic field only; the person still presses "Generate MCQs".
- Draft status (`DraftStatus.tsx`): "Saved to your account" or "Saved on this device only" (or "Draft saved locally" when no session), "Saving…", "Not saved. Retrying", "Reset to defaults", "Tap again to reset", "Clear this MCQ set", "Clear saved draft", "Tap again to clear".
- Validation messages (`types/index.ts`):
  - "Topic is required"
  - "Question type is required"
  - "Difficulty level is required"
  - "Context setting is required"
  - "Use N characters or fewer." (N is 200 for Topic and Preparing for, 100 for type and difficulty, 1000 for instructions, 5000 for past questions).

**States**

- **Empty**: the empty state above, with the topic examples.
- **Loading**: a busy banner above the form, role status, text "Generating questions. This can take a few seconds. Your settings are kept." When adding more questions: "Adding more questions. This can take a few seconds. Your current set is kept." The "Stop waiting" button stops waiting. After it, the text reads: "Stopped waiting. The server may still finish, and nothing new is shown." The inputs stay as typed.
- **Error**: a red alert under the submit button with the error text. The inputs are kept. Errors from the model are shown as sent by the server (see architecture, AI and external calls).
- **Success**: the result replaces the empty state (page 2). The form values stay.

**Actions**

- "Generate MCQs": validates the form, then runs the generator. Confirm: none. Undo: none; a new run replaces the set.
- "Stop waiting": stops showing the answer. The server may still finish. Nothing new is shown.
- Example topic buttons: fill the Topic field. Undo: type a new topic.
- Draft controls: "Reset to defaults" (two taps) restores the defaults and clears the result. "Clear this MCQ set" (two taps in a session) removes the saved draft for this session only.

**Data on this page**: see `data.md` (the draft, the form fields, the result).

---

## Page 2: Result (quiz)

**Identity**

- Same route as page 1. The result replaces the empty state in the same page.
- Source: `webui/src/features/practice/testing-portal/components/results/McqResult.tsx` and `components/quiz/McqQuiz.tsx`, with `McqQuestionCard.tsx`, `StepNavigator.tsx` and `ViewModeToggle.tsx` in `components/quiz/`.
- Client components.

**Purpose**: answer the questions, see at once if each answer is right, and review the reasons.

**Layout regions**

1. Result header: the count heading, and the "Generate more" button.
2. The copy and download controls.
3. The AI label.
4. The view toggle, the score line, and the "Reset answers" button.
5. The step bar (one by one only).
6. The questions (one card each).
7. The summary box (after all questions are answered).

**On-screen text**

- Heading: "N question" or "N questions" (`McqResult.tsx`).
- Button: "Generate more", while running "Generating more…".
- Error under the header: "Couldn't add more questions. {error} Your current set is unchanged."
- Copy controls: "Copy", "Copied", "Download" (`ResultActions.tsx`). The download file is named `mcq-set.md`.
- AI label: "AI-generated. Check important facts before you rely on them." (`AiNotice.tsx`).
- View toggle group, labelled "Question view": "List" and "One by one".
- Score line (live region): "0 of N answered", or "X right of Y answered".
- Button: "Reset answers" (shown while some but not all questions are answered).
- Keys hint (desktop, one by one only): "Keys: A to D answer the current question, ← → move between questions."
- Step bar, labelled "Question navigation":
  - Buttons: "Previous question" and "Next question" (the words "Previous" and "Next" are hidden on phones).
  - Each number button is labelled "Question N", with ", answered", ", correct" or ", wrong" added when it applies.
- Question card:
  - Number badge N.
  - Result line, after an answer: "Correct — A" or "Wrong — correct answer: A".
  - Option buttons A, B, C, D (each shows its text).
  - "Why" (the explanation, after an answer).
  - "How sure were you?" with buttons "Guessed", "Fairly sure", "Sure".
  - "Try again" (clears this question's answer).
  - "Doubt the answer? Ask AI again" (runs the solver, and shows "Checking…" while it runs).
  - "Next question" (one by one only, after an answer).
  - When the AI pick differs from the answer key: "The AI recheck picked X, but the answer key says Y. Read both explanations before you decide which is right." (X and Y are letters.)
- Summary box (all answered):
  - "You answered X of N correctly."
  - "Retry the N you missed" (when some were wrong).
  - "Start over".
  - When some answers were "Sure" and wrong: "You were sure and wrong on N question(s). Those are the ones to re-read first." and a button "Re-read question N".
  - "Done with these questions?" with the button "New set". After the first tap the button reads "Tap again to discard this set of N question(s)".
- AI label is also repeated on the solver result inside the card.

**States**

- **Empty** (no answers yet): "0 of N answered". No card is marked.
- **Partly answered**: score line counts answered questions. "Reset answers" is shown.
- **Answer given**: the card shows the result line, the "Why" text, the confidence buttons and the recheck button. Options are still focusable, but clicks are ignored.
- **All answered**: the summary box appears.
- **Recheck running**: "Checking…" on the button. Result or error appears inside the card. The error is shown as a red box with the error text.
- **Adding questions running**: the busy banner (see page 1). The current set stays on screen.

**Actions**

- Option A to D (button or key): records the answer. Confirm: none. Undo: "Try again".
- Confidence buttons: record how sure the person was. Can be changed at any time. Undo: press the other level.
- "Try again": clears the answer and confidence for this question. Undo: answer again.
- "Doubt the answer? Ask AI again": sends the question, options and context to the model. Does not change the answer key.
- "Previous question", "Next question" and arrow keys: move between questions. No data change.
- "Reset answers": clears all answers and confidences in the set. Confirm: none. Undo: answer again.
- "Retry the N you missed": clears only wrong answers and opens the first missed question. Undo: answer again.
- "Re-read question N": opens the first question marked sure and wrong (one by one view).
- "New set" (two taps within 4 seconds): clears the result. Undo: generate a new set. The old answers are dropped the next time a set is shown.
- "Copy" or "Download": copies or saves the set as Markdown, with the answer and the reason for each question.

**Data on this page**: see `data.md` (the answer record and the result).
