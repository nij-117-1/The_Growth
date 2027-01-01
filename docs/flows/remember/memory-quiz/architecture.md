# Memory Quiz: architecture

## Parts

- **Pages** (`webui/src/app/(authenticated)/remember/memory-quiz/`):
  - `layout.tsx` uses the shared Memory layout (tab bar).
  - `page.tsx` reads the question bank and the `topic` search parameter. It passes the topic summary to the quiz and restarts the quiz when the topic changes.
- **Quiz component** (`webui/src/features/learning/memory-questions/components/QuizPage.tsx`): the question, the reveal step, the knew and missed buttons, the typed-answer box, skip, the early-practice mode, and the counts. Client component. The code lives with the Question Bank.
- **Quiz states** (`webui/src/features/learning/memory-questions/components/QuizStates.tsx`): the caught-up panel ("You're caught up"), the early-done panel, and the session summary ("This session").
- **Memory Quiz pieces** (`webui/src/features/learning/memory-quiz/`):
  - `components/QuizTopicChooser.tsx`: the topic list with due counts.
  - `components/QuizEmpty.tsx`: the empty state when there is nothing to quiz.
  - `components/QuizRoundBar.tsx`: a thin bar of this run's answers (decorative).
  - `lib/topics.ts`: `summariseTopics` counts questions per topic and how many are due.
- **Server actions** (`webui/src/features/learning/memory-questions/actions/crud.ts`): `pickQuizQuestionAction` (the next question), `answerAndPickNextAction` (records an answer and picks the next one in one call).
- **Pure rules** (`webui/src/features/learning/memory-questions/lib/`):
  - `review.ts`: `applyReview` (the box and the due time after an answer) and `pickQuestion` (random choice among due, or not-yet-due in early mode, excluding the one just shown).
  - `quiz-session.ts`: the Knew, Missed, and Skipped counts in session storage.
  - `compare.ts`: a rough text match that suggests "knew" or "missed" against the typed answer. The learner decides.
  - `options.ts`: the quiz mode names.

## Server and browser split

- The server picks the next question, records each answer, and decides whether it was early. The browser shows the question and sends the knew or missed choice.
- The browser keeps the typed answer for this question only. It is not sent, except as a hint shown on screen.
- Session counts are kept in the browser's session storage, so they survive a reload in the same tab but not a new tab.
- Each answer carries an attempt id, so a retry (for example after a network error) is not recorded twice.

## Request path

```text
Page load (memory-quiz/page.tsx)
  → loadQuestionBankAction()                    [server action]
  → summariseTopics(questions, asOf)            [memory-quiz/lib/topics.ts]
  → QuizPage with the topic summary

Show answer and choose (QuizPage)
  → answerAndPickNextAction({ attemptId, id, correct, next })
  → validateIdentity(), master subject check
  → applyReview(question, correct, now, early)   [review.ts]
  → write the question under the file lock        [db.ts]
  → pickQuestion(...) for the next question        [review.ts]
  → screen shows the next question, or CaughtUpPanel / EarlyDonePanel
```

## Connections to other apps

- Reads and writes the question bank (see [Question Bank](../question-bank/README.md)).
- The "Open review" link from Memory Drills and Today's "Start quiz" both land here.
- Missed Spaced Revision items appear in this quiz as due questions.

## AI and external calls

- None on the quiz. No model is called from the quiz, and no typed answer is sent.
- The typed-answer suggestion is computed on the page by a text comparison.
- eu-compliance-review does not apply to the quiz itself; it applies to the Question Bank generator that creates the questions.
