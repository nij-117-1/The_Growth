# Question Bank: architecture

## Parts

- **Pages** (`webui/src/app/(authenticated)/remember/memory-questions/`):
  - `layout.tsx` uses the shared Memory layout (tab bar).
  - `page.tsx` is the bank list. It reads the question bank and the `topic` search parameter.
  - `[id]/page.tsx` is one question. It shows "Question not found" when the id is unknown for this owner and subject.
  - `loading.tsx` and `[id]/loading.tsx`: loading screens.
- **Components** (`webui/src/features/learning/memory-questions/components/`):
  - `QuestionBankPage.tsx`: the generate section, the add section, search, topic filter, the paged list, and the quiz links.
  - `AddQuestionForm.tsx`: the form to write your own question.
  - `TopicShelves.tsx`: one collapsible shelf per topic, each with its own quiz link.
  - `QuestionDetail.tsx`: show and hide the answer, edit, and delete.
  - `QuizPage.tsx` and `QuizStates.tsx`: the quiz. Described in [Memory Quiz](../memory-quiz/architecture.md).
- **Server actions** (`webui/src/features/learning/memory-questions/actions/crud.ts`): load the bank, get one question, generate questions, add a question, edit, delete, answer and pick the next question, and set up the quiz.
- **Pure rules** (`webui/src/features/learning/memory-questions/lib/`):
  - `review.ts`: the box rules and the review-time rules. `BOX_INTERVAL_DAYS` is `[0, 1, 3, 7, 14, 30]`. A correct answer moves up one box; a miss goes to box 0 and is due now. An early miss is a real miss. An early correct answer does not move the schedule.
  - `options.ts`: the question types, the count choices, and the "Other" rule.
  - `generate.ts`: server-only model call for questions.
  - `topics.ts`: topic counts for the shelves and the "due" counts.
  - `compare.ts`: a rough text match of the typed answer against the saved answer. Suggests "knew" or "missed"; the learner decides.
  - `quiz-session.ts`: the counts for the current quiz run (Knew, Missed, Skipped), kept in session storage for the tab.
  - `db.ts`: reads and writes the question file under a lock.
- **Storage** (`lib/db.ts`): one file, `memory-questions.json`, in the data folder (`DATA_DIR`).

## Server and browser split

- The server decides which question is due, saves each answer, moves the box, and returns the next question. The browser shows it.
- The typed answer in the quiz stays in the browser and is not saved. Only the knew or missed choice is sent.
- Generation happens only when you press Generate. The example fills the form and does nothing else.
- Each answer has an attempt id, so a retried answer is not recorded twice.

## Request path

```text
Generate questions (QuestionBankPage)
  → generateMemoryQuestionsAction({ content, label, count, questionType })  [server action]
  → validateIdentity(); master subject check
  → generateMemoryQuestions(...)                       [lib/generate.ts]
      → getLlmForCurrentUser({ tier: "light" })
      → runStructured(...) with sections Content, Number of questions, Question type
  → drop empty answers and duplicate questions (same normalised text within the topic)
  → add to memory-questions.json (box 0, due now)
  → list shows "Added N AI-generated questions to your bank."
```

```text
Answer in the quiz (QuizPage)
  → answerAndPickNextAction(attemptId, id, correct, next)
  → applyReview(question, correct, now, early)          [review.ts]
  → write the question under the lock
  → pickQuestion(...) for the next one
  → screen shows the next question, or "You're caught up"
```

## Connections to other apps

- **Create mnemonics** and the **Memory Drills** "use it on something of yours" box add questions here.
- **Spaced Revision** sends missed items here (`addMissedItemsAction`), and reads the due counts for Today.
- **Memory Quiz** runs the review session on these questions (see that app).

## AI and external calls

- **What runs on the server**: the model call in `generate.ts`, through the signed-in user's model configuration (`getLlmForCurrentUser`, light tier).
- **What user data is sent**: the pasted content (up to 4000 characters), the topic name, the number of questions, the question type, a variation seed, and the active master subject as hidden context (`learning/lib/structured.ts`).
- **What comes back**: a list of question and answer pairs. The server keeps at most the number asked (or 8 when auto) and drops empty or repeated ones.
- **On failure**: "The model returned no new questions for this topic. Try again or change the text." or the error from the model call. Your text stays in the form.
- **Disclosure**: the page shows "Your text is sent to the AI model set up for your account." above the Generate button.
- **eu-compliance-review applies**: learner content goes to a model, and the results are stored with it.
