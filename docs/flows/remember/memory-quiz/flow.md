# Memory Quiz: flow

## Pages in order

1. **Quiz (due mode)**: `/remember/memory-quiz` or `?topic=<name>`. One question at a time.
2. **Caught up**: same page. Shown when nothing is due.
3. **Early practice**: same page, early mode. Shown after "Practise early".
4. **Empty**: same page, when there are no questions to ask.

Steps for one question:

1. The question appears with its topic. Try to recall the answer.
2. Press **Show answer** (or Space or S). The answer appears, with the typed answer (if you wrote one) beside it.
3. Press **I knew it** (K) or **I missed it** (M). The answer is recorded and the next question appears.
4. Or press **Skip for now**. Skipped questions are counted but not recorded as answers.

Branches:

- Nothing due, bank has questions → caught-up panel with "Practise early" and "Question Bank".
- Nothing due, bank empty → empty state with "Go to Question Bank".
- Early mode, all not-due questions shown → "No more questions to practise early" → "Back to due questions".
- A topic with no due questions → empty state for the topic, with "Quiz all topics".
- Save of an answer fails → "Could not save your answer. Please try again." with "Save answer again".
- Next question fails to load → "Could not load the next question." with "Load next question".

---

## Page 1: Quiz

### Identity

- Route: `/remember/memory-quiz` (and `?topic=<name>`).
- Source: `webui/src/app/(authenticated)/remember/memory-quiz/page.tsx`. Component: `QuizPage.tsx`.
- Server component shell; the quiz is a client component.
- Route group `(authenticated)` removed: `/remember/memory-quiz`.
- Browser title: "Memory Quiz | Learning". The page heading is "Memory Quiz".

### Purpose

Ask the due questions one at a time and record whether you knew each one.

### Layout regions

1. Heading "Memory Quiz" and the one-line instruction (hidden on phones).
2. "Question Bank" link.
3. Topic chooser (links with due counts).
4. The question card: topic badge, type badge, and the question text. Early badge in early mode.
5. Answer area: the typed-answer box (before reveal), then the reveal with the typed answer and the answer text, then the knew and missed buttons.
6. Keyboard hint line (desktop).
7. Session counts and the round bar.

### On-screen text

- Heading: "Memory Quiz".
- Instruction: "Recall the answer in your head first, then reveal it to check." (hidden on phones).
- Link: "Question Bank".
- Question card badges: the topic, the question type, and "Early" in early mode.
- Question label for screen readers: "Question: <question>".
- Typed answer label: "Your answer (optional)". Hint: "Enter shows the answer. Shift+Enter adds a line. It is not saved or sent anywhere."
- Reveal: "Your answer" (when typed), "Answer" (the saved answer).
- Suggestion line: "Suggestion from a simple text match: you knew it" or "…you missed it". Then "You decide."
- Buttons: "Show answer", "Skip for now", "I knew it", "I missed it".
- Keyboard hint: "Keys: Space or S = show answer" (before reveal) or "Keys: K = knew it, M = missed it" (after reveal).
- Early note: "Practising early: these are not due yet. A correct answer does not move their next review." Button: "Back to due questions".
- Error: "Could not load your questions" with the retry; "Your answer was not saved yet." or "Your progress is saved." with "Save answer again" or "Load next question".
- Save error: "Could not save your answer. Please try again." or "Could not load the next question."

### States

- **Question**: the card and buttons above.
- **Empty bank**: "No questions to quiz yet" with "Go to Question Bank" and "Quiz all topics".
- **No due questions in topic**: "There are no questions to quiz right now." with the same links.
- **Caught up**: "You're caught up", "Next review: <date and time>", "Practise early", "Question Bank".
- **Early done**: "No more questions to practise early", "Every question that is not due yet has been shown in this practice run.", "Back to due questions".
- **Loading**: the page's loading screen.
- **Error**: "Could not load your questions" with "Try again".
- **Saving**: buttons disabled while the answer is saved.

### Actions

- Show answer: reveals the answer. No save.
- I knew it / I missed it: records the answer and moves on. No confirm.
- Skip for now: moves on without recording an answer. Counted as skipped for this session.
- Practise early: starts early mode (only when caught up).
- Back to due questions: returns to due mode.
- Topic chips: change the topic (the quiz restarts).

### Data on this page

See [data.md](data.md).

---

## Page 2: Caught up

Part of page 1 (state "caught up").

### On-screen text

- "You're caught up", "Next review: <time>", "Practise early", "Question Bank".
- Note: "Early practice uses questions that are not due yet. A correct answer does not move their next review."

### Actions

- Practise early: starts early mode.
- Question Bank: opens the bank.

---

## Page 3: Early practice

Part of page 1 (early mode).

### On-screen text

- Badge "Early" on each question.
- Note "Practising early: these are not due yet. A correct answer does not move their next review." and "Back to due questions".
- Done state: "No more questions to practise early" and its note.

---

## Page 4: Empty

Part of page 1.

### On-screen text

- "No questions to quiz yet".
- With an empty bank: "The quiz asks questions from your Question Bank. Write one or generate some from your notes."
- With a bank that has nothing for this topic: "There are no questions to quiz right now."
- Example box: "Example, not saved to your bank" with the question "What is the capital of France?" and "Answer: Paris".
- Links: "Go to Question Bank" and "Quiz all topics" (when a topic is chosen).

---

## Session summary

Rendered by the quiz's session summary component (`SessionSummary`) and the round bar. The exact condition for showing it was not traced in full.

- Heading: "This session".
- Counts: "Knew", "Missed", "Skipped".
- Bar: a thin bar of the three counts (decorative; the counts are the text).
