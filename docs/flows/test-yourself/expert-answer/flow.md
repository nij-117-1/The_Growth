# Expert Answer: flow

One route, `/test-yourself/expert-answer`. The steps are in the order a person meets them.

## Steps

1. **Open the app**. The page opens on the session list for this tool (heading "Your answer sessions").
   - Branch: "Continue" opens a session; "New session" creates one.
2. **Ask a question** (page 1). Type it, or press one of the example questions.
   - Branch: the example questions are shown only while the question box is empty.
   - Branch: optional settings sit in "More options": Context, Difficulty, Response Format and Custom Instructions.
3. **Press "Generate Answer"**.
   - Branch: validation messages stop the request.
   - Branch: while running, the busy banner shows and "Stop waiting" is available.
4. **Read the answer** (page 2). Open "Key concepts", or press a follow-up question to ask it.
5. **Reopen a past answer** from "Past results" on page 1, or clear the list.

---

## Page 1: Form (and empty result)

**Identity**

- Route: `/test-yourself/expert-answer`.
- Source: `webui/src/app/(authenticated)/test-yourself/expert-answer/page.tsx` (server component) renders `webui/src/features/practice/testing-portal/components/forms/AnswerForm.tsx` (client component) inside `ToolSessions`.
- Route group: `(authenticated)` and `test-yourself` are folders. The real URL is `/test-yourself/expert-answer`.

**Purpose**: ask one hard question and get a model answer written for the given context.

**Layout regions**

1. Page heading and description (from the shell).
2. Draft status and controls in the header.
3. Past results list (passed to the shell as its history area; placement on screen was read from code, not seen).
4. The form column: the question box, the examples (when empty), the "More options" panel, the data note, and the submit row.
5. The result column: the empty state, or the answer (page 2).

**On-screen text**

- Heading: "Expert Answer" (`AnswerForm.tsx`, prop `title`; `page.tsx`, `SetPageTitle`).
- Description: "See what a strong answer sounds like. Ask any hard question, then follow the likely next questions." (`AnswerForm.tsx`).
- Session list: heading "Your answer sessions"; description "Ask a high-level question and get a comprehensive subject-matter-expert answer." (`page.tsx` metadata).
- Question box:
  - Label "Question".
  - Placeholder "e.g. Explain Consensus Mechanisms in Blockchain.".
  - Hint "Up to 2,000 characters.".
- Examples (shown only while the question is empty):
  - Heading "Or start with an example".
  - Three buttons: "How would you design a rate limiter?", "Explain consensus mechanisms in blockchain.", "Why did you choose that database, and what would make you change it?". A click fills the question box and focuses it; the person still presses "Generate Answer".
- "More options" (folded). Its summary shows Difficulty, Response Format and Context, separated by " · ". Inside:
  - "Context", placeholder "e.g. Job Interview for Senior Developer".
  - "Difficulty" (select with custom entry), placeholder for custom "e.g. Principal Engineer". Options: Beginner, Intermediate, Advanced, Expert.
  - "Response Format" (select). Options: Bullet Points, Paragraph, Step-by-Step, Technical Whitepaper.
  - "Custom Instructions (optional)", placeholder "e.g. Compare PoW, PoS, and PBFT.", hint "Up to 1,000 characters. Words like tone, length or sources work well.".
- Data note: "What you enter here is sent to an AI model to create this result. Leave out personal or confidential information."
- Submit: "Generate Answer". While running: "Thinking as an expert…".
- Past results (`ResultHistory.tsx`):
  - Heading "Past results".
  - Each entry: its label, the saved time, and "Open".
  - Button "Clear history"; after the first tap "Tap again to clear all" (the second tap within 4 seconds clears).
- Empty result (`EmptyResult`): title "No answer yet"; text "You get a model answer, the key concepts it covers, and the questions that could come next."
- Validation messages (`types/index.ts`):
  - "Question is required"
  - "Context is required"
  - "Difficulty is required"
  - "Use 2000 characters or fewer." (question); "Use 200 characters or fewer." (context); "Use 100 characters or fewer." (difficulty); "Use 1000 characters or fewer." (instructions).

**States**

- **Empty**: the examples and the empty result.
- **Loading**: busy banner "Thinking as an expert. This can take a few seconds. Your question is kept." and "Stop waiting". After stopping: "Stopped waiting. The server may still finish, and nothing new is shown."
- **Error**: red alert under the submit button with the error text; the question is kept.
- **Success**: the answer replaces the empty result; a new entry appears in Past results.
- **Past result opened**: the form takes that entry's inputs, and the answer shows.

**Actions**

- "Generate Answer": validates, then runs. Undo: none; the answer is added to Past results.
- Example buttons: fill the question box. Undo: edit the text.
- "Open" on a past result: replaces the form values and the current answer with the saved ones. Undo: open another entry or run a new answer.
- "Clear history" (two taps): deletes all past results. Undo: none.
- Draft controls: "Reset to defaults" (two taps) and "Clear saved draft" (two taps).

**Data on this page**: see `data.md`.

---

## Page 2: Answer

**Identity**

- Same route. The answer replaces the empty result on the same page.
- Source: `webui/src/features/practice/testing-portal/components/results/AnswerResult.tsx`.
- Client component.

**Purpose**: show the answer, the concepts it covers, and the likely next questions, and let the person ask one.

**Layout regions**

1. Heading "Expert Answer" and the question it answers.
2. The answer text.
3. The folded key concepts list.
4. The follow-up questions.
5. The AI label and the result actions.

**On-screen text**

- Heading: "Expert Answer".
- Question line: "Question:" followed by the question text.
- Answer text: Markdown written by the model, with "## " sections where the format asks for them.
- Key concepts (folded): "Key concepts (N)", where N is the count, and the list of concepts.
- Follow-up heading: "They might ask next". Up to three buttons, each with a follow-up question.
- AI label: "AI-generated. Check important facts before you rely on them."
- Result actions: "Copy", "Copied", "Download", "Regenerate".

**States**

- **Answer shown**: the text, concepts and follow-ups.
- **Regenerating**: "Regenerate" and the follow-up buttons are disabled while the run works.
- **No key concepts or follow-ups**: those parts are not shown.

**Actions**

- A follow-up button: sets the question box to that question and asks it at once. Undo: the previous answer is in Past results.
- "Regenerate": runs the same question again with the current inputs.
- "Copy": copies the answer, with "**Key concepts:**" and the list, when there are any. "Download": saves `expert-answer.md`.
- "Key concepts (N)": opens or closes the list. No data change.

**Data on this page**: see `data.md`.
