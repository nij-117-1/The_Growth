# Theoretical Questions: flow

One route, `/test-yourself/theoretical`. The steps are in the order a person meets them.

## Steps

1. **Open the app**. The page opens on the session list for this tool ("Your question set sessions").
   - Branch: "Continue" opens a session; "New session" creates one.
2. **Set a topic** (page 1). Type one, or press an example topic.
3. **Press "Generate Questions"** (or open "More options" first to set the count, type, difficulty, context, source text, instructions or past questions).
   - Branch: validation messages stop the request.
   - Branch: while running, the busy banner shows and "Stop waiting" is available.
4. **Answer a question** (page 2). Write an answer, or attach a photo of one, then press "Grade my answer".
5. **Read the grade**. Press "Show a model answer" for an expert answer to the same question.
6. **Move on**: "Next question" (after a grade, in one by one view), or "Go to question N" in the progress strip, or "Generate more".

---

## Page 1: Form (and empty result)

**Identity**

- Route: `/test-yourself/theoretical`.
- Source: `webui/src/app/(authenticated)/test-yourself/theoretical/page.tsx` (server component) renders `webui/src/features/practice/testing-portal/components/forms/TheoreticalForm.tsx` (client component) inside `ToolSessions`.
- Route group: `(authenticated)` and `test-yourself` are folders. The real URL is `/test-yourself/theoretical`.

**Purpose**: ask for open-ended questions on a topic, for practice in explaining reasoning.

**Layout regions**

1. Page heading and description (from the shell).
2. Draft status and controls in the header.
3. The form column: Topic, the example topics row, Number of Questions, "More options" (Question Type, Difficulty, Preparing for, Source Context, Custom Instructions, Past Questions), the data note, and the submit row.
4. The result column: the sample (empty) or the question set (page 2).

**On-screen text**

- Heading: "Theoretical Questions" (`TheoreticalForm.tsx`, prop `title`; `page.tsx`, `SetPageTitle`).
- Description: "Practise explaining your thinking. Get scenario questions, answer in your own words, and get a grade with what to improve." (`TheoreticalForm.tsx`).
- Session list: heading "Your question set sessions"; description "Generate theoretical and open-ended questions on any topic." (`page.tsx` metadata).
- Topic field: label "Topic", placeholder "e.g. Microservices".
- Example topics row: "Try:" followed by three buttons, "Microservices", "Incident response", "Database indexing". The row is labelled "Example topics". A click fills the topic only.
- "Number of Questions" slider (1 to 5), with the count shown as "N question" or "N questions".
- "More options" (folded). Inside:
  - "Question Type" (select): Academic, Practical, Case Study, Philosophical, Architectural.
  - "Difficulty" (select): Basic, Intermediate, Advanced, Architectural.
  - "Preparing for": placeholder "e.g. High-Tech Enterprise Interview".
  - "Source Context (optional)": placeholder "Paste source text or data to analyze.".
  - "Custom Instructions (optional)": placeholder "e.g. Focus on speed vs consistency.".
  - "Past Questions" (folded box), with the field "Previously generated questions" and the placeholder "One question per line — previous questions to ensure variety.".
- Data note: "What you enter here is sent to an AI model to create this result. Leave out personal or confidential information."
- Submit: "Generate Questions". While running: "Generating questions…".
- Note under the button, once a set exists: "A new set replaces these questions and any answers you saved for them."
- Empty state (`ExampleQuestion` in `TheoreticalForm.tsx`):
  - Heading "No questions yet".
  - Text "Example of what you will get for “Microservices” (sample, not generated):".
  - Sample question (quoted): "Your team's monolith is slowing releases. How would you split it into services, and which data would stay shared?".
  - Focus line: "Focus: service boundaries. A strong answer names the boundaries, who owns each dataset, and how the services talk to each other.".
- Validation messages (`types/index.ts`): "Topic is required"; "Question type is required"; "Difficulty level is required"; "Context setting is required"; and "Use N characters or fewer." (200 for topic and preparing for, 100 for type and difficulty, 5000 for source and past questions, 1000 for instructions).
- Busy banner: "Generating questions. This can take a few seconds. Your settings are kept." and, when adding: "Adding more questions. This can take a few seconds. Your current questions are kept.". "Stop waiting" is available.

**States**

- **Empty**: the sample question card.
- **Loading**: busy banner (above). Inputs stay as typed.
- **Error**: red alert under the submit button; inputs kept.
- **Success**: page 2 replaces the sample.

**Actions**

- "Generate Questions": validates, then runs. Undo: none; a new set replaces the old one.
- Example topic buttons: fill the topic. Undo: type a new topic.
- Draft controls: "Reset to defaults" (two taps) clears the result; "Clear this question set" (two taps in a session) removes the saved draft for this session.

**Data on this page**: see `data.md`.

---

## Page 2: Question set

**Identity**

- Same route. The set replaces the sample on the same page.
- Source: `webui/src/features/practice/testing-portal/components/results/TheoreticalResult.tsx`, `TheoreticalQuestionCard.tsx`; `components/quiz/StepNavigator.tsx` and `ViewModeToggle.tsx`.
- Client components.

**Purpose**: answer each question in writing, grade it, compare with a model answer, and track progress across the set.

**Layout regions**

1. Header: the count heading, the view toggle, and "Generate more".
2. The copy and download controls and the AI label.
3. The progress box: the progress sentence, the "Go to question N" button, and a progress bar.
4. The step navigator (one by one view).
5. One card per question.

**On-screen text**

- Heading: "N question" or "N questions".
- View toggle group "Question view": "List" and "One by one".
- Button: "Generate more", while running "Generating more…".
- Error under the header: "Couldn't add more questions. {error} Your current questions are unchanged.".
- Copy and download: "Copy", "Copied", "Download" (file `theoretical-questions.md`).
- AI label: "AI-generated. Check important facts before you rely on them.".
- Progress sentence (`describeTheoreticalProgress`), one of:
  - "Answer a question, then grade it to see your score." (nothing answered)
  - "N of M answered. Grade them to see your score." (answered, none graded)
  - "N of M graded · average X.X / 10" (some graded; the average is shown with one decimal)
- Button "Go to question N" (the next question to open).
- Step navigator, labelled "Question navigation". Each number button is labelled "Question N", with ", answered", ", graded" or nothing added.
- Question card:
  - Number badge N and the question text.
  - Focus label (the focus area from the model).
  - Folded box "Hint: what a great answer covers" with the evaluation criteria.
  - Label "Your answer"; placeholder "Write your answer here, then grade it against the objective.".
  - Image panel (folded): "Attach an image (optional)" or "Image attached: {file name}". Inside: label "Answer image (optional)", hint "PNG, JPG, or WEBP — a handwritten answer, diagram, or screenshot. Not saved between visits.".
  - Button "Grade my answer"; while running "Grading…". "Stop waiting" appears beside it.
  - Button "Show a model answer"; while running "Writing model answer…". "Stop waiting" appears beside it.
  - Data note: "Grading sends the question and your answer or image to an AI model. Leave out personal information.".
  - Validation under the answer: "Write an answer or attach an image before grading.".
  - Hidden status line after a grade: "Graded X.X out of 10.".
  - After a grade: the feedback (`GraderFeedback`, see `../performance-grader/flow.md` for its headings and text).
  - Button "Next question" (after a grade, in one by one view, not on the last question).
  - Hidden status line: "Expert answer ready.".
  - After a model answer: the answer (`AnswerResult`, see `../expert-answer/flow.md` for its text).

**States**

- **Not started**: the question and empty answer box. The step chip is unmarked.
- **Answered**: the answer is saved; the chip reads "answered". Editing the answer clears the grade.
- **Grading**: "Grading…", "Stop waiting". On stop, focus returns to the "Grade my answer" button.
- **Graded**: the feedback appears; the chip reads "graded"; the progress box updates.
- **Model answer running**: "Writing model answer…", "Stop waiting". On stop, focus returns to "Show a model answer".
- **Error**: red alerts under the answer (grading) or under the card (model answer). The answer is kept.

**Actions**

- Typing in "Your answer": saves the answer, and clears any grade for it. Undo: the grade must be requested again.
- "Grade my answer": sends the answer and any image to the grader. Saves the grade. Undo: edit and grade again.
- "Show a model answer": creates an expert answer for this question. Saves it. Undo: press again for a new one.
- "Next question", "Previous", "Next" and "Go to question N": move between questions. No data change.
- "Generate more": adds questions; the answered ones are kept. Undo: none.
- "Copy" and "Download": copy or save the questions, with focus and criteria. No data change.

**Data on this page**: see `data.md`.
